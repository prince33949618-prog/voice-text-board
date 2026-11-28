// logo-main.svg → PWA PNG 아이콘 (A03 app-icon.png)
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path");
(async () => {
  const svg = fs.readFileSync(path.join(__dirname, "../public/icons/logo-main.svg"), "utf8");
  const b = await chromium.launch();
  for (const size of [192, 512]) {
    const p = await b.newPage({ viewport: { width: size, height: size } });
    await p.setContent(`<html><body style="margin:0;background:#101C2E">${svg.replace("<svg ", `<svg width="${size}" height="${size}" `)}</body></html>`);
    const out = path.join(__dirname, `../public/icons/app-icon-${size}.png`);
    await p.screenshot({ path: out, omitBackground: false });
    if (size === 512) fs.copyFileSync(out, path.join(__dirname, "../assets/brand/app-icon.png"));
  }
  await b.close();
})();
