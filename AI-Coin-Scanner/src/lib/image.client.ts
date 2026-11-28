"use client";

export interface PreparedImage {
  dataUrl: string;       // 미리보기용 (기기 안에서만 사용)
  base64: string;        // API 전송용
  mediaType: "image/jpeg";
  width: number;
  height: number;
  quality: { ok: boolean; issues: string[]; sharpness: number; brightness: number; glare: number };
}

const MAX_SIDE = 1600;

async function decode(file: Blob): Promise<ImageBitmap | HTMLImageElement> {
  try {
    return await createImageBitmap(file);
  } catch {
    // HEIC 등 createImageBitmap 미지원 형식은 <img> 디코딩 시도 (Safari 는 HEIC 지원)
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      return img;
    } catch {
      throw new Error("이 브라우저에서 열 수 없는 이미지 형식입니다. JPG·PNG·WEBP로 변환해 주세요. (HEIC는 iPhone Safari에서 지원)");
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}

/** 크기 최적화 + 화질 검사 (흔들림·흐림·빛 반사·어두움) */
export async function prepareImage(file: Blob): Promise<PreparedImage> {
  const src = await decode(file);
  const w0 = "naturalWidth" in src ? src.naturalWidth : src.width;
  const h0 = "naturalHeight" in src ? src.naturalHeight : src.height;
  const scale = Math.min(1, MAX_SIDE / Math.max(w0, h0));
  const w = Math.round(w0 * scale), h = Math.round(h0 * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(src, 0, 0, w, h);
  const quality = inspect(ctx, w, h);
  const dataUrl = canvas.toDataURL("image/jpeg", 0.88);
  return { dataUrl, base64: dataUrl.split(",")[1], mediaType: "image/jpeg", width: w, height: h, quality };
}

function inspect(ctx: CanvasRenderingContext2D, w: number, h: number) {
  // 중앙 60% 영역을 축소 샘플링해서 검사
  const sw = 320, sh = Math.max(1, Math.round((320 * h) / w));
  const c = document.createElement("canvas");
  c.width = sw; c.height = sh;
  const cx = c.getContext("2d", { willReadFrequently: true })!;
  cx.drawImage(ctx.canvas, w * 0.2, h * 0.2, w * 0.6, h * 0.6, 0, 0, sw, sh);
  const { data } = cx.getImageData(0, 0, sw, sh);
  const gray = new Float32Array(sw * sh);
  let sum = 0, blown = 0;
  for (let i = 0; i < gray.length; i++) {
    const v = 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2];
    gray[i] = v; sum += v; if (v > 250) blown++;
  }
  // 라플라시안 분산 = 선명도
  let lsum = 0, lsq = 0, n = 0;
  for (let y = 1; y < sh - 1; y++) for (let x = 1; x < sw - 1; x++) {
    const i = y * sw + x;
    const l = gray[i - sw] + gray[i + sw] + gray[i - 1] + gray[i + 1] - 4 * gray[i];
    lsum += l; lsq += l * l; n++;
  }
  const sharpness = lsq / n - (lsum / n) ** 2;
  const brightness = sum / gray.length;
  const glare = blown / gray.length;
  const issues: string[] = [];
  if (sharpness < 40) issues.push("사진이 흐리거나 흔들렸습니다. 초점을 맞춰 다시 촬영해 주세요.");
  if (brightness < 45) issues.push("사진이 너무 어둡습니다. 밝은 곳에서 촬영해 주세요.");
  if (glare > 0.08) issues.push("빛 반사가 강합니다. 조명을 비스듬히 두고 촬영해 주세요.");
  return { ok: issues.length === 0, issues, sharpness: Math.round(sharpness), brightness: Math.round(brightness), glare: +glare.toFixed(3) };
}

/** 원본 사진에서 bbox 영역 잘라내기 (동전별 자동 크롭) */
export async function cropDataUrl(dataUrl: string, bbox: [number, number, number, number], pad = 0.08): Promise<string> {
  const img = new Image();
  img.src = dataUrl;
  await img.decode();
  const [x, y, bw, bh] = bbox;
  const W = img.naturalWidth, H = img.naturalHeight;
  const sx = Math.max(0, (x - bw * pad) * W), sy = Math.max(0, (y - bh * pad) * H);
  const sw = Math.min(W - sx, bw * (1 + 2 * pad) * W), sh = Math.min(H - sy, bh * (1 + 2 * pad) * H);
  const c = document.createElement("canvas");
  const size = 360;
  c.width = size; c.height = Math.round((size * sh) / sw) || size;
  c.getContext("2d")!.drawImage(img, sx, sy, sw, sh, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.85);
}
