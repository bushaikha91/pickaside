// يفرض حدود المعمارية حتى يبقى التحويل لنيتيف رخيصاً.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
const walk = d => readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const rules = [
  { dir: 'src/core', forbid: [/from ['"](?!\.)[^'"]+['"]/, /\b(window|document|localStorage|sessionStorage|indexedDB|navigator)\b/, /from ['"]\.\.\/(ui|platform)/], msg: 'core: نقي، بدون مكتبات/DOM/منصة' },
  { dir: 'src/ui', forbid: [/@capacitor\//, /\bindexedDB\b/, /\blocalStorage\b/, /from ['"]\.\.\/(\.\.\/)?platform\/(web|capacitor)/], msg: 'ui: يتعامل مع المنصة عبر platform/index فقط' },
  { dir: 'src/platform', forbid: [/from ['"]\.\.\/ui/], msg: 'platform: لا يعتمد على ui' }
];
let bad = 0;
for (const r of rules) for (const f of walk(r.dir).filter(f => /\.tsx?$/.test(f) && !/\.test\./.test(f))) {
  const src = readFileSync(f, 'utf8');
  for (const re of r.forbid) if (re.test(src)) { console.error(`✗ ${f}: ${r.msg}  [${re}]`); bad++; }
}
if (bad) process.exit(1); console.log('✓ حدود المعمارية سليمة');
