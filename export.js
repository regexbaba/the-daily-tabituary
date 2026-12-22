// Turns the front page into a PNG entirely on this computer: the page is
// copied into an SVG with its fonts and pictures embedded, then painted.

const WIDTH = 1240;
const SCALE = 2;

async function toDataUrl(url) {
  const blob = await (await fetch(url)).blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

async function embeddedStyles() {
  const sheets = [...document.querySelectorAll('link[rel="stylesheet"]')];
  let css = (await Promise.all(sheets.map(async (s) => (await fetch(s.href)).text()))).join('\n');
  for (const [match, path] of [...css.matchAll(/url\('([^']+)'\)/g)]) {
    css = css.replace(match, `url('${await toDataUrl(path)}')`);
  }
  return css;
}

export async function saveAsImage(frontPage, filename) {
  await document.fonts.ready;
  const copy = document.createElement('div');
  copy.className = 'paper exporting';
  copy.append(frontPage.cloneNode(true));

  const canvases = frontPage.querySelectorAll('canvas');
  copy.querySelectorAll('canvas').forEach((canvas, i) => {
    const image = new Image();
    image.src = canvases[i].toDataURL();
    canvas.replaceWith(image);
  });
  for (const image of copy.querySelectorAll('img')) {
    if (!image.src.startsWith('data:')) image.src = await toDataUrl(image.src);
  }

  // Measure the copy off screen at its final width.
  const stage = document.createElement('div');
  stage.style.cssText = 'position: fixed; left: -9999px; top: 0; visibility: hidden';
  stage.append(copy);
  document.body.append(stage);
  await Promise.all([...copy.querySelectorAll('img')].map((image) => image.decode().catch(() => {})));
  const height = Math.ceil(copy.getBoundingClientRect().height);
  stage.remove();

  const style = document.createElement('style');
  style.textContent = await embeddedStyles();
  copy.prepend(style);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${height}">`
    + `<foreignObject width="100%" height="100%">${new XMLSerializer().serializeToString(copy)}</foreignObject></svg>`;

  const picture = new Image();
  picture.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await picture.decode();

  const canvas = Object.assign(document.createElement('canvas'), { width: WIDTH * SCALE, height: height * SCALE });
  const context = canvas.getContext('2d');
  context.fillStyle = getComputedStyle(document.body).backgroundColor;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(picture, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('Canvas produced no image');

  const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: filename });
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}
