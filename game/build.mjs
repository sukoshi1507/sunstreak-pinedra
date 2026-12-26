// Concatenates src/ into one self-contained index.html
import fs from 'fs';
const d = new URL('./src/', import.meta.url).pathname;
const js = fs.readdirSync(d).filter(f => f.endsWith('.js')).sort().map(f => `// ===== ${f}\n` + fs.readFileSync(d + f, 'utf8')).join('\n');
const shell = fs.readFileSync(d + 'shell.html', 'utf8');
fs.writeFileSync(new URL('./index.html', import.meta.url).pathname, shell.replace('/*GAME*/', () => '"use strict";\n' + js.replace(/<\/script/g, '<\\/script')));
console.log('index.html', (fs.statSync(new URL('./index.html', import.meta.url).pathname).size / 1024 | 0) + ' KB');
