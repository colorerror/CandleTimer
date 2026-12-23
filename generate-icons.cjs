const fs = require("fs"),
  sharp = require("sharp");
const mark =
  '<rect x="4" y="4" width="56" height="56" rx="16" fill="#2563eb"/><path d="M20 39h24l-4-6V26a8 8 0 0 0-16 0v7z" fill="none" stroke="white" stroke-width="3.5" stroke-linejoin="round"/><path d="M28 45h8M32 15v3" stroke="white" stroke-width="3.5" stroke-linecap="round"/><circle cx="46" cy="18" r="6" fill="#bfdbfe"/><path d="M46 14v4l2 1" stroke="#2563eb" stroke-width="1.5" fill="none" stroke-linecap="round"/>';
(async () => {
  fs.mkdirSync("assets", { recursive: true });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${mark}</svg>`;
  fs.writeFileSync("assets/icon.svg", svg);
  await sharp(Buffer.from(svg))
    .resize(512, 512)
    .png()
    .toFile("assets/icon.png");
  const png = await sharp(Buffer.from(svg)).resize(256, 256).png().toBuffer();
  const header = Buffer.alloc(22);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(1, 4);
  header.writeUInt16LE(1, 10);
  header.writeUInt16LE(32, 12);
  header.writeUInt32LE(png.length, 14);
  header.writeUInt32LE(22, 18);
  fs.writeFileSync("assets/icon.ico", Buffer.concat([header, png]));
  for (let n = 0; n <= 99; n++) {
    const s = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><rect x="0" y="1" width="32" height="30" rx="6" fill="#2563eb"/><text x="16" y="23" font-family="Arial" font-weight="bold" font-size="24" text-anchor="middle" fill="white">${n}</text></svg>`;
    await sharp(Buffer.from(s)).png().toFile(`assets/tray-${n}.png`);
  }
})();
