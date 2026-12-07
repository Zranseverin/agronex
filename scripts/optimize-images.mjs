import sharp from 'sharp';
import { stat } from 'node:fs/promises';

for (const name of ['cacao', 'cafe']) {
  const input = `src/assets/${name}.png`;
  const output = `src/assets/${name}.webp`;
  await sharp(input).webp({ quality: 82 }).toFile(output);
  const before = (await stat(input)).size;
  const after = (await stat(output)).size;
  console.log(`${name}: ${before} → ${after} bytes (${Math.round((1 - after / before) * 100)}% saved)`);
}
