import { readdir, readFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import assert from 'node:assert/strict';

// Transfer-size budgets: detect regressions, not a real-world speed benchmark.
const files = await readdir('dist/assets');
let javascript = 0;
let css = 0;
let images = 0;
for (const file of files) {
  const data = await readFile(`dist/assets/${file}`);
  if (file.endsWith('.js')) javascript += gzipSync(data).length;
  if (file.endsWith('.css')) css += gzipSync(data).length;
  if (/\.(png|webp|jpe?g|avif)$/.test(file)) images += data.length;
}
console.log(`Build budgets: JS gzip ${javascript} B; CSS gzip ${css} B; images ${images} B`);
assert.ok(javascript < 160 * 1024, 'JavaScript exceeds 160 KiB gzip');
assert.ok(css < 12 * 1024, 'CSS exceeds 12 KiB gzip');
assert.ok(images < 300 * 1024, 'Images exceed 300 KiB');
