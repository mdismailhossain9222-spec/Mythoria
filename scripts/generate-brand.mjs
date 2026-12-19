import sharp from "sharp";
import { mkdir, writeFile } from "node:fs/promises";

// The supplied MYTHORIA logo sheet is the reference for this traced geometry.
// All lockups and icons below are generated from these SAME emblem and
// angular wordmark paths; do not substitute a font for the wordmark.
const ring = "M66 7C27 21 1 58 1 100C1 155 45 199 100 199S199 155 199 100C199 58 173 21 134 7";
const letterM = "M25 40H55L100 102L145 40H175V166H145V92L100 151L55 92V166H25Z";
const diamond = "M100 45L109 61L100 77L91 61Z";
const letters = [
  "M0 0H17L44 40L71 0H88V94H71V31L44 70L17 31V94H0Z",
  "M108 0H126L146 34L166 0H184L155 54V94H137V54Z",
  "M196 0H271V16H242V94H224V16H196Z",
  "M291 0H309V38H348V0H366V94H348V55H309V94H291Z",
  "M406 0H445L465 20V74L445 94H406L386 74V20ZM413 16L404 25V69L413 78H438L447 69V25L438 16Z",
  "M485 0H541L562 20V45L545 62L563 94H542L526 66H503V94H485ZM503 16V50H535L544 41V25L535 16Z",
  "M582 0H599V94H582Z",
  "M614 94L643 0H663L692 94H673L653 24L633 94Z",
];
const white = "#F8F7F4";
const black = "#08090D";
const red = "#D51235";

function symbol(ink) {
  return `<path d="${ring}" fill="none" stroke="${ink}" stroke-width="3.4"/><path d="${letterM}" fill="${ink}"/><path d="${diamond}" fill="${red}"/>`;
}
function wordmark(ink) {
  return letters.map((path) => `<path d="${path}" fill="${ink}" fill-rule="evenodd"/>`).join("");
}
function svg(viewBox, content) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" role="img">${content}</svg>`;
}

await mkdir("public/assets/brand", { recursive: true });
for (const [name, ink] of [["light", white], ["dark", black]]) {
  const emblem = svg("0 0 200 200", symbol(ink));
  const horizontal = svg("0 0 875 150", `<g transform="translate(3 3) scale(.72)">${symbol(ink)}</g><g transform="translate(184 27) scale(.96)">${wordmark(ink)}</g>`);
  const stacked = svg("0 0 720 371", `<g transform="translate(265 0) scale(.95)">${symbol(ink)}</g><g transform="translate(14 215)">${wordmark(ink)}</g><text x="360" y="353" text-anchor="middle" fill="${ink}" font-family="Arial,sans-serif" font-size="17" font-weight="700" letter-spacing="10">COLLECT YOUR UNIVERSE.</text>`);
  await Promise.all([
    writeFile(`public/assets/brand/emblem-${name}.svg`, emblem),
    writeFile(`public/assets/brand/logo-horizontal-${name}.svg`, horizontal),
    writeFile(`public/assets/brand/logo-stacked-${name}.svg`, stacked),
  ]);
}

// Cobalt backing keeps the reference sheet's red diamond legible at icon size.
const icon = svg("0 0 256 256", `<rect width="256" height="256" rx="45" fill="#102567"/><g transform="translate(28 28)">${symbol(white)}</g>`);
await Promise.all([
  writeFile("src/app/icon.svg", icon),
  writeFile("public/assets/brand/favicon.svg", icon),
  sharp(Buffer.from(icon)).resize(180, 180).png().toFile("src/app/apple-icon.png"),
  sharp(Buffer.from(icon)).resize(180, 180).png().toFile("public/assets/brand/apple-touch-icon.png"),
]);
console.log("Generated MYTHORIA logo variants, favicon and Apple touch icon.");
