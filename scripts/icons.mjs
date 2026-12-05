/**
 * Rasterise the app icons from their SVG sources.
 *
 * The PNGs are committed so the web app and the native wrapper do not need a
 * build-time image toolchain. Run `bun run icons` after editing either SVG.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';

const targets = [
  { source: 'public/icon.svg', output: 'public/icon-192.png', width: 192 },
  { source: 'public/icon.svg', output: 'public/icon-512.png', width: 512 },
  { source: 'public/icon-maskable.svg', output: 'public/icon-maskable-512.png', width: 512 },
];

for (const target of targets) {
  const svg = readFileSync(target.source);
  const png = new Resvg(svg, {
    fitTo: { mode: 'width', value: target.width },
    background: 'rgba(0, 0, 0, 0)',
  })
    .render()
    .asPng();
  writeFileSync(target.output, png);
  console.log(`${target.output} — ${target.width}px`);
}
