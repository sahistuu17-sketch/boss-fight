// Boss Fight in real Chrome, fed with real games served locally.
import puppeteer from 'puppeteer-core'; import https from 'https'; import fs from 'fs';
const all = JSON.parse(fs.readFileSync('data/full.json')), pick = [21, 1, 104, 3, 10, 0, 130, 5].map(i => all[i]);
const li = (g, i) => ({ id: `game000${i}`, variant: 'standard', speed: 'blitz', status: { checkmated: 'mate', resigned: 'resign', timeout: 'outoftime' }[g.end] || 'draw', ...(g.score !== .5 && { winner: (g.score === 1) === (g.color === 'w') ? 'white' : 'black' }), createdAt: g.at, lastMoveAt: g.at + 3e5, moves: g.moves.join(' '), clocks: g.moves.map(() => 9000), players: { [g.color === 'w' ? 'white' : 'black']: { user: { id: 'player_li', name: 'Player_Li' }, rating: g.rating }, [g.color === 'w' ? 'black' : 'white']: { user: { id: 'rival', name: 'Rival' }, rating: g.theirs } } });
const L = pick.map(li); let live = false;
https.createServer({ key: fs.readFileSync('/tmp/k.pem'), cert: fs.readFileSync('/tmp/c.pem') }, (q, r) => {
  const u = new URL(q.url, 'https://' + q.headers.host); r.setHeader('Access-Control-Allow-Origin', '*'); const j = (x, s = 200) => { r.statusCode = s; r.end(JSON.stringify(x)); };
  if (u.host === 'api.chess.com') return j({}, 404);
  if (u.pathname.startsWith('/api/games/user/')) { if (!u.pathname.endsWith('player_li')) return j({}, 404); return r.end(u.searchParams.get('finished') === 'false' ? live ? JSON.stringify({ speed: 'blitz', variant: 'standard', moves: 'e4' }) + '\n' : '' : L.map(g => JSON.stringify(g) + '\n').join('')); }
  if (u.pathname.startsWith('/game/export/')) { const g = L.find(g => u.pathname.includes(g.id)); return g ? j(g) : j({}, 404); }
  r.setHeader('content-type', 'text/html'); r.end(u.host === 'www.chess.com' ? '' : `<body style="background:#161512;height:600px">${u.pathname.includes('live') ? '' : '<div class="result-wrap">1-0</div>'}`);
}).listen(8443);
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: true, enableExtensions: [process.cwd() + '/dist'], args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required', '--disable-features=LocalNetworkAccessChecks', '--host-resolver-rules=MAP lichess.org 127.0.0.1:8443,MAP *.chess.com 127.0.0.1:8443', '--no-proxy-server', '--ignore-certificate-errors'] });
const ok = (c, m) => { console.log(c ? 'PASS' : 'FAIL', m); if (!c) process.exitCode = 1; }, wait = ms => new Promise(r => setTimeout(r, ms));
try {
  const sw = await b.waitForTarget(t => t.type() === 'service_worker', { timeout: 10000 }), base = `chrome-extension://${new URL(sw.url()).host}/`, p = await b.newPage(); p.on('pageerror', e => ok(false, 'pageerror ' + e.message)); p.on('console', m => /Boss Fight|rror/.test(m.text()) && console.log('  console:', m.text()));
  const T = s => p.$eval(s, e => e.innerText), vis = s => p.$eval(s, e => e.checkVisibility()), shot = n => p.screenshot({ path: `/tmp/s/f-${n}.png` }), until = async (f, m, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f().catch(() => false)) return ok(true, `${m} (${((Date.now() - t) / 1000).toFixed(1)} s)`); await wait(100); } ok(false, m + ' (timed out)'); };
  const cdp = await p.createCDPSession(); await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: '/tmp/dl' }); fs.rmSync('/tmp/dl', { recursive: true, force: true });
  await p.setViewport({ width: 1360, height: 764 }); await p.goto(base + 'fight.html'); await wait(3500); await shot('welcome'); ok(await vis('#ring'), 'welcome');
  await p.click('#form .main'); ok((await T('#problem')).includes('at least one'), 'asks for a name');
  await p.type('#lichess', 'nobody'); await p.click('#form .main'); await until(async () => (await T('#problem')).includes('no Lichess player'), 'unknown player explained');
  await p.$eval('#lichess', e => { e.value = 'Player_Li'; }); await p.click('#form .main'); await until(() => vis('#games'), 'list of games'); await wait(1500); await shot('list'); ok((await p.$$('.fight')).length === 8, 'eight cards');
  await p.click('[data-id="https://lichess.org/game0000"]'); await wait(700); ok(await p.$eval('#arena', e => e.open), 'fight opens'); await wait(1500); await shot('intro');
  const fps = await p.evaluate(() => new Promise(r => { let n = 0; const t = performance.now(), f = () => { n++; performance.now() - t < 2000 ? requestAnimationFrame(f) : r(n / 2); }; f(); })); console.log('   frames a second here (no graphics card):', fps);
  const cuts = (await p.$$('#marks i')).length, caps = pick[0].moves.filter(m => m.includes('x')).length + pick[0].moves.at(-1).endsWith('#'); ok(cuts === caps, `a scene for every capture and the mate: ${cuts} of ${caps}`);
  const seek = v => p.$eval('#seek', (e, v) => { e.value = v; e.dispatchEvent(new Event('input')); }, v); await p.click('#play'); ok((await T('#play')) === 'Play', 'pause');
  const at = await p.$$eval('#marks i', x => x.map(e => parseFloat(e.style.left))); await seek(Math.ceil(at[1] * 10) + 4); await wait(400); ok(await vis('#skip'), 'skip is offered during a scene'); await shot('scene'); await p.click('#skip'); await wait(300); ok(!(await vis('#skip')), 'skipped'); await shot('board');
  await p.click('#stage'); await wait(200); ok((await T('#play')) === 'Pause', 'a click on the board plays'); await p.click('#stage');
  await seek(995); await wait(500); await shot('end'); ok(await vis('#after'), 'what next: ' + (await T('#after')).replace(/\n/g, ' / '));
  const before = await p.$eval('#marks', e => e.innerHTML); await p.click('#after button:nth-child(2)'); await wait(600); ok(before !== await p.$eval('#marks', e => e.innerHTML), 'other scenes'); await p.click('#play');
  await seek(200); await p.click('#clip'); await until(async () => fs.readdirSync('/tmp/dl').some(f => /\.(mp4|webm)$/.test(f)), 'clip saved', 60000); console.log('  ', fs.readdirSync('/tmp/dl').map(f => f + ' ' + fs.statSync('/tmp/dl/' + f).size));
  await p.click('#close'); await wait(300); ok(!(await p.$eval('#arena', e => e.open)), 'closed'); 
  const g = await b.newPage(); await g.goto('https://lichess.org/live0001'); await wait(600); ok(!(await g.$('#dv-fight')), 'no button while a game is on'); await g.goto('https://lichess.org/game0001/black'); await wait(800); await g.screenshot({ path: '/tmp/s/f-lichess.png' }); await g.click('#dv-fight'); await wait(2500);
  const q = await (b.targets().filter(t => t.url().endsWith('fight.html')).at(-1)).page(), pages = []; for (const t of b.targets()) if (t.url().endsWith('fight.html')) pages.push(await t.page()); const n = pages.find(x => x !== p); await n.bringToFront(); await wait(1500); ok(await n.$eval('#arena', e => e.open), 'the button on Lichess opens that fight'); await n.close(); await g.close();
  live = true; await p.bringToFront(); await p.click('[data-id="https://lichess.org/game0001"]'); await wait(900); ok(!(await p.$eval('#arena', e => e.open)) && (await T('#note')).includes('live game'), 'shut during a live game: ' + await T('#note')); live = false;
  await p.setViewport({ width: 390, height: 844 }); await p.reload(); await until(() => vis('#games'), 'phone size'); ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scrolling'); await p.click('.fight'); await wait(5000); await shot('phone');
} catch (e) { ok(false, e.stack); }
await b.close(); process.exit();
