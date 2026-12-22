// Prints a favicon as newspaper dots, so even a 16 px icon makes a portrait.

const CELLS = 34;
const SIZE = 680;

export function halftone(src) {
  const canvas = Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE });
  if (src) print(canvas, src).catch(() => {});
  return canvas;
}

async function print(canvas, src) {
  const image = new Image();
  image.src = src;
  await image.decode();

  const small = Object.assign(document.createElement('canvas'), { width: CELLS, height: CELLS });
  const source = small.getContext('2d', { willReadFrequently: true });
  source.imageSmoothingQuality = 'high';
  source.drawImage(image, 0, 0, CELLS, CELLS);
  const { data } = source.getImageData(0, 0, CELLS, CELLS);

  const cells = [];
  let low = 1, high = 0;
  for (let i = 0; i < CELLS * CELLS; i++) {
    const [r, g, b, a] = data.subarray(i * 4, i * 4 + 4);
    const light = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    cells.push({ light, alpha: a / 255 });
    if (a > 200) { low = Math.min(low, light); high = Math.max(high, light); }
  }

  // Stretch the tones so pale icons still leave a mark on the paper.
  const range = high - low;
  const context = canvas.getContext('2d');
  context.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--ink');
  const step = SIZE / CELLS;
  cells.forEach(({ light, alpha }, i) => {
    const tone = range > 0.08 ? (light - low) / range : 0.25;
    const darkness = (0.95 - 0.9 * tone) * alpha;
    if (darkness < 0.04) return;
    context.beginPath();
    context.arc((i % CELLS + 0.5) * step, (Math.floor(i / CELLS) + 0.5) * step,
      Math.sqrt(darkness) * step * 0.62, 0, Math.PI * 2);
    context.fill();
  });
}
