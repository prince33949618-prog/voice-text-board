# AI 동전 감정소 (AI Coin Scanner)

> 잠자고 있는 동전의 가치를 발견하세요.

대한민국 1·5·10·50·100·500원 동전을 촬영하면 AI가 액면가·연도·상태를 읽고, **검증된 거래 DB**로 예상 판매가를 보여주는 모바일 웹앱(PWA)입니다. 회원가입 없이 이용합니다.

| 문서 | 내용 |
|---|---|
| [PRD.md](PRD.md) | 제품 요구사항 |
| [SCREEN_LIST.md](SCREEN_LIST.md) | 25개 화면 · 경로 · 구현 현황 |
| [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) | 색·타이포·컴포넌트·모션 |
| [AI_ANALYSIS_RULES.md](AI_ANALYSIS_RULES.md) | 판독 기준치, 가격 산정 규칙 |
| [IMAGE_ASSET_LIST.csv](IMAGE_ASSET_LIST.csv) | 이미지 114종 · 경로 · 현황 |
| [database/schema.sql](database/schema.sql) | Supabase 스키마 + RLS |

## ⚠️ 데이터 현황 (중요)
- `database/coins.json`의 **336개 동전 유형, 18개 희귀 후보는 모두 검증 전**입니다 (`verified_at: null`). 재질·지름·무게·희귀도는 한국은행 자료와 대조가 필요합니다.
- **발행량은 전부 비어 있습니다.** 공식 자료로 확인한 값만 넣으세요.
- `market_transactions.json` / `market_listings.json`은 **전부 가상 데모 데이터**(`is_demo: true`)입니다. 화면에 "가상 데이터 · 검증 전" 배지가 붙습니다.
- `NEXT_PUBLIC_DEMO_DATA=false`로 배포하면 데모 데이터는 무시되고, 검증된 거래가 없는 동전은 "시세 데이터 부족"으로 표시됩니다. **실서비스 전 반드시 false로 설정하세요.**
- `dealers.json`은 판매 방식 유형만 있고 실제 업체 정보는 없습니다.

## 실행
```bash
cd AI-Coin-Scanner
npm install
cp .env.example .env.local   # 필요 시 API 키 입력
npm run dev                  # http://localhost:3000
npm test                     # 가격 산정·판독 규칙 테스트
npm run build
```
AI 키가 없어도 동작합니다. 이때는 사진 촬영 후 액면가·연도를 직접 입력하는 흐름으로 진행됩니다.

### 환경변수
| 이름 | 설명 |
|---|---|
| `AI_PROVIDER` | `anthropic`(기본) 또는 `gemini` |
| `ANTHROPIC_API_KEY` / `ANTHROPIC_MODEL` | Claude 비전 판독 (서버 전용) |
| `GEMINI_API_KEY` / `GEMINI_MODEL` | Gemini 비전 판독 (서버 전용) |
| `NEXT_PUBLIC_DEMO_DATA` | `true`면 데모 시세 허용, 운영은 `false` |
| `ADMIN_USER` / `ADMIN_PASSWORD` | `/admin` Basic 인증. 비밀번호 미설정 시 관리자 화면 비활성 |
| `ANALYZE_RATE_LIMIT_PER_MIN` | IP당 분당 분석 요청 수 (기본 10) |

## Vercel 배포
이 폴더는 저장소의 하위 디렉터리입니다. Vercel 프로젝트 설정에서 **Root Directory = `AI-Coin-Scanner`**, Framework = Next.js로 지정하고 위 환경변수를 등록하세요.

## 구조
```
src/app/            화면 (/, /scan, /result, /lookup, /catalog, /sell, /vault, /guide, /admin) + API (/api/analyze, /api/report)
src/lib/valuation.ts  가격 산정 엔진 (AI와 분리)
src/lib/analysis.ts   판독 결과 검증·기준치
src/lib/ai.server.ts  비전 모델 호출 (Claude / Gemini)
src/lib/image.client.ts  리사이즈·화질 검사·크롭
src/lib/store.client.ts  세션·설정·IndexedDB 보관함
database/           시드 JSON + schema.sql (tools/generate-db.mjs 로 재생성)
tests/              valuation / recognition / test-cases.json
assets/, design/    이미지 자산 폴더, 실제 구현 화면 캡처
```

## PRD 대비 현재 범위
- 구현: 25개 화면 중 사용자 화면 전체, 관리자 화면은 **읽기 전용 + 업로드 검증**
- 미구현/대체:
  - Supabase 연동 — 스키마만 준비, 데이터는 JSON 번들. `src/lib/catalog.ts`만 교체하면 됨
  - 관리자 쓰기 기능, 오류 제보 저장(현재 서버 로그)
  - OpenCV 객체 탐지 — 다중 동전 위치는 비전 모델의 bbox 사용
  - 이미지 자산 — 브랜드 3종만 제작, 동전 실물 사진 0/72 (일러스트로 대체 표시)
  - 효과음 파일 — WebAudio 합성으로 대체
  - Motion 라이브러리 — CSS 애니메이션으로 대체 (의존성 최소화)
  - 호출 제한·캐시는 인스턴스 메모리 기반 — 운영 시 KV 저장소로 교체 권장
- 인식률 목표(99%/95%/95%)는 **아직 측정하지 않았습니다.** 실제 동전 사진 테스트 셋이 필요합니다.
