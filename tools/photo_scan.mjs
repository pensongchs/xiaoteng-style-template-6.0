/** v6.0.3：扫组件源码，找出「画面里有图片卡（<Pic> / <Photo>）」的组件（含同文件里的子组件一层），plan:check 22 用来核对 camfx.ts 的 PHOTO_COMPS。 */
import fs from 'node:fs';
export const scanPhotoComps = (root = '.') => {
  const reg = fs.readFileSync(`${root}/src/registry.tsx`, 'utf8');
  const ns = Object.fromEntries([...reg.matchAll(/import \* as (\w+) from '\.\/(.+?)'/g)].map((m) => [m[1], m[2]]));
  const single = [...reg.matchAll(/import \{([^}]+)\} from '\.\/(.+?)'/g)].filter((m) => !m[2].startsWith('plan/'));
  const bodyOf = (src, name) => { const m = new RegExp(`(?:export )?const ${name}\\b`).exec(src); if (!m) return ''; const j = src.slice(m.index + 10).search(/\n(?:export )?const [A-Z]/); return src.slice(m.index, j < 0 ? undefined : m.index + 10 + j); };
  const plans = fs.readFileSync(`${root}/src/plan/plans.ts`, 'utf8'), sid = Object.fromEntries([...plans.matchAll(/export const (S\d+[AB]?): Plan = \{\s*id: '([^']+)'/g)].map((m) => [m[1], m[2]]));
  const big = (b) => [...b.matchAll(/<(?:Pic|Photo)\b[^>]*?\bw=\{([^}]+)\}/g)].some((m) => { const v = Number(m[1]); return Number.isNaN(v) || v >= 160; });  // 小头像（<160px）不算图片卡
  const entries = [...[...reg.matchAll(/'([A-Z]+\d+[\w-]*)':\s*(?:(\w+)\.)?(\w+)/g)].map((m) => [m[1], m[2], m[3]]), ...[...reg.matchAll(/\[(S\d+[AB]?)\.id\]:\s*(\w+)/g)].map((m) => [sid[m[1]], undefined, m[2]])];
  const out = [];
  for (const [id, n, name] of entries) {
    const file = n ? ns[n] : single.find((s) => s[1].split(',').map((x) => x.trim()).includes(name))?.[2];
    if (!file) continue;
    const src = fs.readFileSync(`${root}/src/${file}.tsx`, 'utf8'), body = bodyOf(src, name);
    const subs = [...body.matchAll(/<([A-Z]\w+)/g)].map((m) => m[1]).filter((x) => x !== name);
    if (id && (big(body) || subs.some((s) => big(bodyOf(src, s))))) out.push(id);
  }
  return [...new Set(out)].sort();
};
if (import.meta.url === new URL(`file://${(await import("node:path")).resolve(process.argv[1])}`).href) console.log(JSON.stringify(scanPhotoComps()));
