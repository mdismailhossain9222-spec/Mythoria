import sharp from "sharp";
import { mkdir } from "node:fs/promises";

const width = 1200;
const height = 630;
const white = "#F8F7F4";

async function makeOg(name, lines, secondary, reverse = false) {
  const left = reverse ? "#102567" : "#A3112C";
  const right = reverse ? "#A3112C" : "#102567";
  const background = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="${left}"/><path d="M642 0H1200V630H610Z" fill="${right}"/><circle cx="905" cy="315" r="252" fill="none" stroke="${white}" stroke-opacity=".18" stroke-width="2"/><circle cx="905" cy="315" r="193" fill="none" stroke="${white}" stroke-opacity=".1" stroke-width="2"/><path d="M45 571H567" stroke="${white}" stroke-opacity=".45"/><path d="M45 584H171" stroke="${white}" stroke-opacity=".45"/></svg>`);
  const spider = await sharp("public/assets/products/spider-man-mask-720.webp").resize({ width: name === "home" ? 380 : 340 }).png().toBuffer();
  const doom = await sharp("public/assets/products/doctor-doom-mask-720.webp").resize({ width: name === "payment" ? 500 : 410 }).png().toBuffer();
  const logo = await sharp("public/assets/brand/logo-horizontal-light.svg").resize({ width: 310 }).png().toBuffer();
  const text = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><text x="55" y="156" font-family="Arial,sans-serif" font-size="17" font-weight="700" letter-spacing="4" fill="${white}">COLLECT YOUR UNIVERSE. / 001</text>${lines.map((line, index) => `<text x="50" y="${265 + index * 89}" font-family="Arial,sans-serif" font-size="79" font-weight="900" letter-spacing="-4" fill="${white}">${line}</text>`).join("")}<text x="55" y="548" font-family="Arial,sans-serif" font-size="16" font-weight="700" letter-spacing="3" fill="${white}">${secondary}</text></svg>`);
  const art = name === "payment"
    ? [{ input: doom, left: 677, top: 40 }, { input: spider, left: 989, top: 149 }]
    : [{ input: doom, left: 634, top: 65 }, { input: spider, left: 844, top: 109 }];
  await sharp(background).composite([
    ...art,
    { input: text, left: 0, top: 0 },
    { input: logo, left: 55, top: 36 },
  ]).png({ compressionLevel: 9 }).toFile(`public/assets/og/${name}.png`);
}

await mkdir("public/assets/og", { recursive: true });
await makeOg("home", ["THE FACE", "OF A", "LEGEND."], "SPIDER-MAN  /  DOCTOR DOOM");
await makeOg("order", ["MAKE IT", "YOURS."], "CHOOSE YOUR MASKS. BUILD YOUR ORDER.", true);
await makeOg("payment", ["ONE LAST", "LOOK."], "REVIEW. SELECT. COLLECT.");
console.log("Generated unique 1200 × 630 Open Graph images.");
