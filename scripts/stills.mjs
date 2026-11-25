// 用法：node scripts/stills.mjs <outDir> "S1-ThreeFactors:30,60" ...
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
import path from 'node:path';
import fs from 'node:fs';
const [out, ...specs] = process.argv.slice(2);
fs.mkdirSync(out, {recursive: true});
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
for (const spec of specs) {
  const [id, frames] = spec.split(':');
  const composition = await selectComposition({serveUrl, id});
  for (const fr of frames.split(',').map(Number)) {
    const file = path.join(out, `${id}_f${String(fr).padStart(3, '0')}.jpg`);
    await renderStill({serveUrl, composition, frame: fr, output: file, imageFormat: 'jpeg', jpegQuality: 90});
    console.log(file);
  }
}
