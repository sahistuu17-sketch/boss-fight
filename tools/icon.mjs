import puppeteer from 'puppeteer-core'; import fs from 'fs'; import { build } from 'esbuild';
const r = await build({ stdin: { contents: `import * as S from './src/scene.js'; window.S=S;`, resolveDir: '.' }, bundle: true, write: false, format: 'iife' });
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox'] }), p = await b.newPage(); await p.addScriptTag({ content: r.outputFiles[0].text });
for (const [n, d] of Object.entries(await p.evaluate(async () => { const art = await S.loadPieces(), out = {};
  for (const n of [16, 48, 128]) { const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); S.drawWall(x, 512, 512, S.PAPER.mate, 0, [256, 300]);
    if (n > 16) { x.fillStyle = '#17181d'; x.fillRect(0, 420, 512, 92); x.fillStyle = '#fffdf8'; x.fillRect(0, 404, 512, 16); x.drawImage(art.bN.out, 36, -4, 440, 440); } else x.drawImage(art.bN.out, -10, -10, 532, 532);
    let s = c; while (s.width > n * 2) { const h = document.createElement('canvas'); h.width = h.height = s.width / 2; h.getContext('2d').drawImage(s, 0, 0, h.width, h.width); s = h; }
    const o = document.createElement('canvas'); o.width = o.height = n; const y = o.getContext('2d'); y.imageSmoothingQuality = 'high'; y.drawImage(s, 0, 0, n, n); out[n] = o.toDataURL().split(',')[1]; } return out; }))) fs.writeFileSync(`static/icons/${n}.png`, Buffer.from(d, 'base64'));
await b.close();
