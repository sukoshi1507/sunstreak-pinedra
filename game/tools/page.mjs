// Headless test harness: node tools/page.mjs "<js expr>" out-prefix  (expr may return dataURL(s), or JSON)
import { spawn } from 'child_process'; import fs from 'fs'; import os from 'os'; import path from 'path';
const root = path.resolve(new URL('..', import.meta.url).pathname), prof = fs.mkdtempSync(path.join(os.tmpdir(), 'ss-'));
const [expr, out = 'out', size = '1280x1000', file = 'index.html'] = process.argv.slice(2);
const ch = spawn('chromium', ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + prof, '--window-size=' + size.replace('x', ','), '--no-first-run', '--autoplay-policy=no-user-gesture-required', ...(process.env.GPU ? ['--enable-gpu', '--ignore-gpu-blocklist'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']), '--mute-audio', 'file://' + path.join(root, file) + (process.env.HASH ?? '#dev')], { stdio: ['ignore', 'ignore', 'pipe'] });
const kill = () => { ch.kill('SIGKILL'); setTimeout(() => { fs.rmSync(prof, { recursive: true, force: true }); process.exit(); }, 200); };
setTimeout(() => { console.log('TIMEOUT'); kill(); }, +(process.env.T || 60) * 1000);
let buf = ''; const port = await new Promise(r => ch.stderr.on('data', d => { buf += d; const m = buf.match(/127\.0\.0\.1:(\d+)/); m && r(m[1]); }));
let tg; for (let i = 0; i < 50 && !tg; i++) { tg = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page' && t.url.startsWith('file')); tg || await new Promise(r => setTimeout(r, 100)); }
const ws = new WebSocket(tg.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r); let id = 0; const wait = {};
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) wait[m.id](m); else if (m.method === 'Runtime.exceptionThrown') console.log('EXC', m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); else if (m.method === 'Runtime.consoleAPICalled') console.log('LOG', ...m.params.args.map(a => a.value ?? a.description)); };
const cmd = (method, params = {}) => new Promise(r => { wait[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
await cmd('Runtime.enable'); await cmd('Page.enable'); await new Promise(r => setTimeout(r, 400));
const sources = expr.startsWith('@') ? fs.readFileSync(expr.slice(1), 'utf8') : expr;
globalThis.shot = 0; const r = await cmd('Runtime.evaluate', { expression: `(async()=>{${sources}})()`, awaitPromise: true, returnByValue: true });
if (r.result.exceptionDetails) console.log('ERR', r.result.exceptionDetails.exception?.description); let v = r.result.result?.value;
const save = (u, n) => { fs.writeFileSync(n, Buffer.from(u.split(',')[1], 'base64')); console.log('wrote', n); };
if (v && v.files) for (const k in v.files) save(v.files[k], out + k); else if (typeof v === 'string' && v.startsWith('data:')) save(v, out + '.png'); else if (v !== undefined) console.log(typeof v === 'string' ? v : JSON.stringify(v));
if (process.env.PAGE) { const s = await cmd('Page.captureScreenshot'); fs.writeFileSync(out + '-page.png', Buffer.from(s.result.data, 'base64')); }
kill();
