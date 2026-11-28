// Сборка без зависимостей: node build.mjs
//   dist/index.html          — рабочая версия для публикации артефактом claude.ai
//   dist/prototype-app.html  — кликабельный прототип: тот же код на демо-базе в браузере
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
const read = p => readFileSync(new URL(p, import.meta.url), 'utf8');
const list = dir => readdirSync(new URL(dir, import.meta.url)).filter(f => !f.startsWith('.')).sort();
const css = list('./src/styles/').map(f => read('./src/styles/' + f)).join('');
const js = list('./src/js/').map(f => read('./src/js/' + f)).join('\n');
const tpl = read('./src/template.html');
const page = code => tpl.replace('{{CSS}}', () => css).replace('{{JS}}', () => code);
mkdirSync(new URL('./dist/', import.meta.url), { recursive: true });
const app = page(js);
writeFileSync(new URL('./dist/index.html', import.meta.url), app);

const BLOB = "const blob=id=>id?'/_blob/'+id:'';";
if (!js.includes(BLOB)) throw new Error('blob() не найден — обновите замену для прототипа');
const protoJs = js.split('window.claude').join('window.__protoClaude')
  .replace(BLOB, "const blob=id=>id?(window.__protoBlob(id)||''):'';");
const proto = list('./src/proto/').map(f => read('./src/proto/' + f));
const protoPage = (aud, title) => page([`window.__protoAud=${JSON.stringify(aud)};`, proto[0], proto[1], protoJs, proto[2], 'window.__protoBoot();'].join('\n'))
  .replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`);
const out = { 'prototype-app.html': protoPage('all', 'Соседи — прототип, все роли'),
  'prototype-resident.html': protoPage('resident', 'Соседи — прототип для жителей'),
  'prototype-ksk.html': protoPage('ksk', 'Соседи для КСК — прототип кабинета') };
for (const [f, html] of Object.entries(out)) writeFileSync(new URL('./dist/' + f, import.meta.url), html);
console.log('dist/index.html', (app.length / 1024).toFixed(0) + ' KB;', Object.keys(out).join(', '));
