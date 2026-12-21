import { readFile, writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";

// Retain the flat, high-contrast face at tab sizes. ICO stores the same PNGs in a single directory.
function faviconBundle(images) {
  const header = Buffer.alloc(6 + 16 * images.length);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  let offset = header.length;

  images.forEach((image, index) => {
    const entry = 6 + index * 16;
    header[entry] = image.readUInt32BE(16);
    header[entry + 1] = image.readUInt32BE(20);
    header.writeUInt16LE(1, entry + 4);
    header.writeUInt16LE(32, entry + 6);
    header.writeUInt32LE(image.length, entry + 8);
    header.writeUInt32LE(offset, entry + 12);
    offset += image.length;
  });

  return Buffer.concat([header, ...images]);
}

function launcherIcon(mascot, maskable = false) {
  // Keep the face inside the central safe circle on devices with custom icon shapes.
  const scale = maskable ? 0.81 : 1;

  return `<svg viewBox="0 0 512 512" fill="none">
    ${mascot.defs}
    <defs>
      <linearGradient id="sky" x1=".3" y1="0" x2=".58" y2="1">
        <stop stop-color="#d9d0ff"/><stop offset=".6" stop-color="#ab94ff"/><stop offset="1" stop-color="#8162f4"/>
      </linearGradient>
      <pattern id="grid" width="71" height="71" patternUnits="userSpaceOnUse" patternTransform="rotate(-10)">
        <path d="M0 71V0H71" stroke="#fff" stroke-width="4" opacity=".2"/>
      </pattern>
    </defs>
    <rect width="512" height="512" fill="url(#sky)"/>
    <rect width="512" height="512" fill="url(#grid)"/>
    <g transform="translate(256 256) scale(${scale})">
      <use href="#spark" transform="translate(159 -127) scale(.95)" fill="#fff"/>
      <use href="#spark" transform="translate(-168 141) scale(.8)" fill="#fff"/>
      <g stroke="#201d3b" stroke-linejoin="round" stroke-linecap="round">
        <use href="#spark" transform="translate(-150 -164) scale(1.8)" stroke-width="3.2" fill="#fff"/>
        <use href="#spark" transform="translate(138 178) scale(1.8)" stroke-width="3.2" fill="#ffdf49"/>
        <g transform="translate(0 36) scale(1.62) rotate(8)" stroke-width="4.5">${mascot.head}</g>
      </g>
    </g>
  </svg>`;
}

const browser = await chromium.launch();

try {
  const page = await browser.newPage();

  async function render(svg, size, path) {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(`<style>body{margin:0}svg{display:block;width:100%}</style>${svg}`);
    return page.screenshot({ path, omitBackground: true });
  }

  const favicon = await readFile("public/favicon.svg", "utf8");
  const images = [];

  for (const size of [16, 32, 48]) {
    images.push(await render(favicon, size, `public/favicon-${size}x${size}.png`));
  }

  await writeFile("public/favicon.ico", faviconBundle(images));

  await page.setContent(await readFile("public/art/hero.svg", "utf8"));

  const mascot = await page.evaluate(() => ({
    defs: document.querySelector("svg defs").outerHTML,
    head: document.querySelector("#mascot-head").outerHTML,
  }));

  const icon = launcherIcon(mascot);

  await render(icon, 180, "public/apple-touch-icon.png");
  await render(icon, 192, "public/icons/icon-192.png");
  await render(icon, 512, "public/icons/icon-512.png");
  await render(launcherIcon(mascot, true), 512, "public/icons/maskable-512.png");
} finally {
  await browser.close();
}
