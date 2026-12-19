import sharp from "sharp";
import { mkdir } from "node:fs/promises";

// The source renderers supplied a checkerboard *inside* the image rather than
// transparency. Flood-fill only the neutral, bright background from the edges;
// enclosed silver details and white eye lenses are deliberately left intact.
async function cutOut(input) {
  const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const count = width * height;
  const background = new Uint8Array(count);
  const queue = new Int32Array(count);
  let head = 0;
  let tail = 0;

  function isBackground(index) {
    const offset = index * 4;
    const r = data[offset];
    const g = data[offset + 1];
    const b = data[offset + 2];
    const low = Math.min(r, g, b);
    const high = Math.max(r, g, b);
    return low > 96 && high - low < 38;
  }

  function enqueue(index) {
    if (!background[index] && isBackground(index)) {
      background[index] = 1;
      queue[tail++] = index;
    }
  }

  for (let x = 0; x < width; x++) {
    enqueue(x);
    enqueue((height - 1) * width + x);
  }
  for (let y = 0; y < height; y++) {
    enqueue(y * width);
    enqueue(y * width + width - 1);
  }
  while (head < tail) {
    const index = queue[head++];
    const x = index % width;
    if (x > 0) enqueue(index - 1);
    if (x + 1 < width) enqueue(index + 1);
    if (index >= width) enqueue(index - width);
    if (index + width < count) enqueue(index + width);
  }

  for (let i = 0; i < count; i++) {
    const pixel = i * 4;
    const y = Math.floor(i / width);
    const r = data[pixel];
    const g = data[pixel + 1];
    const b = data[pixel + 2];
    // Discard the rendered floor shadow, which isn't part of the mask itself.
    const floorShadow = y > height * 0.86 && Math.min(r, g, b) > 50 &&
      Math.max(r, g, b) - Math.min(r, g, b) < 27;
    if (background[i] || floorShadow) {
      data[pixel + 3] = 0;
    } else {
      const x = i % width;
      const onEdge = (x > 0 && background[i - 1]) || (x + 1 < width && background[i + 1]) ||
        (i >= width && background[i - width]) || (i + width < count && background[i + width]);
      data[pixel + 3] = onEdge ? 192 : 255;
    }
  }
  return sharp(data, { raw: { width, height, channels: 4 } });
}

await mkdir("public/assets/products", { recursive: true });
for (const { source, asset } of [
  { source: "spider-mask", asset: "spider-man-mask" },
  { source: "doom-mask", asset: "doctor-doom-mask" },
]) {
  const image = await cutOut(`scripts/source-art/${source}-original.png`);
  for (const width of [360, 720, 1080]) {
    const resized = image.clone().resize({ width, withoutEnlargement: true });
    await Promise.all([
      resized.clone().webp({ quality: 84, effort: 6 }).toFile(`public/assets/products/${asset}-${width}.webp`),
      resized.clone().avif({ quality: 62, effort: 5 }).toFile(`public/assets/products/${asset}-${width}.avif`),
    ]);
  }
  console.log(`Exported transparent AVIF and WebP artwork for ${asset}.`);
}
