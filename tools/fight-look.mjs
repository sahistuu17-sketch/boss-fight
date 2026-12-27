// node tools/fight-look.mjs gameIndex WxH time ...  stills of a fight; "end+1" and "s0+2" (first cartoon) work as times
import puppeteer from 'puppeteer-core'; import fs from 'fs'; import { build } from 'esbuild';
const [gi, size, ...ts] = process.argv.slice(2), g = JSON.parse(fs.readFileSync('data/full.json'))[gi], [w, h] = size.split('x').map(Number);
const r = await build({ stdin: { contents: `import * as B from './src/fight.js'; window.B=B;`, resolveDir: '.' }, bundle: true, write: false, format: 'iife' }), f = fs.readFileSync(`dist/fonts/latin-600.woff2`).toString('base64');
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox'] }), p = await b.newPage(); p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => console.log(m.text()));
await p.setContent(`<style>@font-face{font-family:Plex;font-weight:600;src:url(data:font/woff2;base64,${f})}</style><canvas></canvas>`); await p.addScriptTag({ content: r.outputFiles[0].text });
const url = await p.evaluate(async (g, w, h, ts) => { await document.fonts.load('600 40px Plex'); const s = B.replay(g, 5), art = await B.load(), v = B.layout(w, h), n = v.wide ? 3 : 5, k = 2000 / n / v.W, kh = v.H * k;
  console.log('length', s.length.toFixed(1), s.cuts.map(c => `${c.id}/${c.place} ${c.T.toFixed(1)}`).join(' | '), 'cues', B.cues(s).length);
  const c = document.querySelector('canvas'); c.width = 2000; c.height = Math.ceil(ts.length / n) * kh; const x = c.getContext('2d'), sc = s.cuts;
  ts.forEach((t, i) => { const [a, d] = t.split('+'); const T = a === 'end' ? B.showTime(s, s.fin.F + .001) + +d : a[0] === 's' ? sc[a.slice(1)].T + +d : +a; x.save(); x.translate(i % n * 2000 / n, Math.floor(i / n) * kh); x.scale(k * .99, k * .99); x.beginPath(); x.rect(0, 0, v.W, v.H); x.clip(); const t0 = performance.now(); for (let i=0;i<1;i++) B.draw(x, art, s, T, { boss: 'The White King, 2343', me: 'You' }, v); x.restore(); console.log(t,(performance.now()-t0).toFixed(0)+'ms'); }); return c.toDataURL('image/jpeg', .85); }, g, w, h, ts);
fs.writeFileSync('/tmp/s/m.jpg', Buffer.from(url.split(',')[1], 'base64')); await b.close();
