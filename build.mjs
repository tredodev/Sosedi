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
const protoCode = [proto[0], proto[1], protoJs, proto[2], 'window.__protoBoot();'].join('\n');
writeFileSync(new URL('./dist/prototype-app.html', import.meta.url), page(protoCode).replace(/<title>[^<]*<\/title>/, '<title>Соседи для КСК — прототип</title>'));
console.log('dist/index.html', (app.length / 1024).toFixed(0) + ' KB', '· dist/prototype-app.html', (page(protoCode).length / 1024).toFixed(0) + ' KB');
