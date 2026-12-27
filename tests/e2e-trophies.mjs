// The trophy page in real Chrome, fed with real games served locally.
import puppeteer from 'puppeteer-core'; import https from 'https'; import fs from 'fs';
const st = JSON.parse(fs.readFileSync('data/state.json')), H = m => m === 'other' ? 'resigned' : m;
const seen = new Map(); for (const w of Object.values(st.won)) for (const g of w.games) seen.set(g.id, g);
const all = [...seen.values()].sort((a, b) => a.at - b.at), clk = s => `0:${String(Math.floor(s / 60)).padStart(2, '0')}:${(s % 60).toFixed(1).padStart(4, '0')}`;
const cc = g => { const mv = g.moves.split(' '), mate = mv.at(-1).endsWith('#'), last = (mv.length % 2 === 1) === (g.color === 'w') ? mv.length - 1 : mv.length - 2, me = { username: 'player_17', rating: g.rating, result: 'win' }, foe = { username: g.against, rating: g.theirs, result: mate ? 'checkmated' : 'timeout' };
  return { url: g.id, rules: 'chess', time_class: g.speed, time_control: '180+2', end_time: g.at / 1000, white: g.color === 'w' ? me : foe, black: g.color === 'w' ? foe : me, pgn: `[Event "Live Chess"]\n\n${mv.map((m, i) => `${(i >> 1) + 1}${i % 2 ? '...' : '.'} ${m} {[%clk ${clk(i === last ? g.left ?? 9 : 60)}]}`).join(' ')} 1-0` }; };
const months = {}; for (const g of all.slice(0, -1)) { const d = new Date(g.at), k = `${d.getUTCFullYear()}/${String(d.getUTCMonth() + 1).padStart(2, '0')}`; (months[k] ??= []).push(cc(g)); }
const extra = cc(all.at(-1)); let li = null; const J = { li: [] };
https.createServer({ key: fs.readFileSync('/tmp/k.pem'), cert: fs.readFileSync('/tmp/c.pem') }, async (q, r) => {
  const u = new URL(q.url, 'https://' + q.headers.host); r.setHeader('Access-Control-Allow-Origin', '*');
  const j = (x, s = 200) => { r.statusCode = s; r.end(JSON.stringify(x)); };
  if (u.host === 'api.chess.com') { const [, , , user, , y, m] = u.pathname.split('/'); if (user !== 'player_17') return j({}, 404); if (y === 'archives') return j({ archives: Object.keys(months).map(k => `https://api.chess.com/pub/player/${user}/games/${k}`) }); await new Promise(r => setTimeout(r, 60)); return j({ games: months[`${y}/${m}`] || [] }); }
  if (u.pathname === '/api/user/player_li') return j({ id: 'player_li', username: 'player_li', count: { all: J.li.length } });
  if (u.pathname.startsWith('/api/games/user')) { const s = +u.searchParams.get('since') || 0; return r.end(u.searchParams.get('finished') === 'false' ? '' : J.li.filter(g => g.createdAt >= s).map(g => JSON.stringify(g) + '\n').join('')); }
  if (u.pathname.startsWith('/game/export/')) return j(li);
  r.setHeader('content-type', 'text/html'); r.end(u.host === 'www.chess.com' ? '' : '<body data-user="Player_Li" style="background:#161512;height:600px"><div class="game__meta"><section class="status">Checkmate</section></div>');
}).listen(8443);
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: true, enableExtensions: [process.cwd() + '/dist'], args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required', '--disable-features=LocalNetworkAccessChecks', '--host-resolver-rules=MAP lichess.org 127.0.0.1:8443,MAP *.chess.com 127.0.0.1:8443', '--no-proxy-server', '--ignore-certificate-errors'] });
const ok = (c, m) => { console.log(c ? 'PASS' : 'FAIL', m); if (!c) process.exitCode = 1; }, wait = ms => new Promise(r => setTimeout(r, ms)), shot = (p, n, o) => p.screenshot({ path: `/tmp/s/t-${n}.png`, ...o });
try {
  const sw = await b.waitForTarget(t => t.type() === 'service_worker', { timeout: 10000 }), base = `chrome-extension://${new URL(sw.url()).host}/`;
  const p = await b.newPage(); p.on('pageerror', e => ok(false, 'pageerror ' + e.message)); await p.setViewport({ width: 1360, height: 820 }); await p.goto(base + 'trophies.html'); 
  const T = s => p.$eval(s, e => e.innerText), vis = s => p.$eval(s, e => e.checkVisibility()), until = async (f, m, ms = 20000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f().catch(() => false)) return ok(true, m); await wait(100); } ok(false, m + ' (timed out)'); };
  const cdp = await p.createCDPSession(); await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: '/tmp/dl' }); fs.rmSync('/tmp/dl', { recursive: true, force: true });
  await wait(2500); ok(await vis('#start'), 'welcome'); await shot(p, 'welcome');
  await p.click('#form .main'); ok((await T('#problem')).includes('at least one'), 'asks for a name');
  await p.type('#chesscom', 'nobody_x'); await p.click('#form .main'); await until(async () => (await T('#problem')).includes('no chess.com player'), 'unknown player explained');
  await p.$eval('#chesscom', e => { e.value = 'player_17'; }); await p.click('#form .main'); await wait(1500); await shot(p, 'reading'); console.log('  ', await T('#year'), await T('#count'));
  await until(() => p.$eval('#show', e => e.open), 'the show starts by itself', 30000); await wait(6500); await shot(p, 'show1'); ok((await T('#next')) === 'Next', 'five in a row');
  for (let i = 0; i < 4; i++) { await p.click('#next'); await wait(300); } await wait(6000); await shot(p, 'show5'); ok((await T('#next')) === 'To my trophy room', 'the last one');
  await p.click('#picture'); await until(async () => fs.readdirSync('/tmp/dl').some(f => f.endsWith('.png')), 'picture saved');
  await p.click('#clip'); await until(async () => fs.readdirSync('/tmp/dl').some(f => /\.(mp4|webm)$/.test(f)), 'clip saved', 40000); console.log('  ', fs.readdirSync('/tmp/dl'));
  await p.click('#next'); await wait(1500); ok(await vis('#room'), 'room'); console.log('  ', await T('#score'), '|', await T('#life'), '|', await T('#hunt')); await shot(p, 'room', { fullPage: true });
  const cases = await p.$$eval('button.case', x => x.length); ok(cases >= 20, 'cases ' + cases);
  const d = new Date(all.at(-1).at), k = `${d.getUTCFullYear()}/${String(d.getUTCMonth() + 1).padStart(2, '0')}`; (months[k] ??= []).push(extra);
  await p.reload(); await until(async () => (await T('#note')).includes('1 new game'), 'only the new game is read'); console.log('  ', await T('#note'));
  // Lichess: castling mate straight after the game
  const mk = (id, moves, at) => ({ id, variant: 'standard', status: 'mate', winner: 'white', createdAt: at - 1e5, lastMoveAt: at, speed: 'blitz', moves, players: { white: { user: { id: 'player_li', name: 'Player_Li' }, rating: 2000 }, black: { user: { id: 'x', name: 'x' }, rating: 1990 } } });
  J.li = [mk('aaaaaaa1', 'e4 e5 Qh5 Nc6 Bc4 Nf6 Qxf7#', Date.now() - 9e6)];
  await p.click('#accounts'); await p.type('#lichess', 'player_li'); await p.click('#form .main'); await until(() => vis('#room'), 'second account added', 30000); if (await p.$eval('#show', e => e.open)) await p.click('#close');
  li = mk('bbbbbbb2', 'd4 e6 Nf3 f5 Nc3 Nf6 Bg5 Be7 Bxf6 Bxf6 e4 fxe4 Nxe4 b6 Ne5 O-O Bd3 Bb7 Qh5 Qe7 Qxh7+ Kxh7 Nxf6+ Kh6 Neg4+ Kg5 h4+ Kf4 g3+ Kf3 Be2+ Kg2 Rh2+ Kg1 O-O-O#', Date.now()); J.li.push(li);
  const L = await b.newPage(); await L.goto('https://lichess.org/game/bbbbbbb2/white'); await wait(1500); const said = await L.$eval('#dv-note', e => e.innerText).catch(() => ''); ok(said.includes('New trophy: '), 'note after a Lichess game: ' + said); await p.bringToFront(); await L.bringToFront(); await L.evaluate(() => document.querySelector('#dv-note button').click()); await wait(1200); const pg = []; for (const t of b.targets()) if (t.url().endsWith('trophies.html')) pg.push(await t.page()); const q = pg.find(x => x !== p); await q.setViewport({ width: 1360, height: 820 }); await wait(9000); ok(await q.$eval('#show', e => e.open), 'See it opens the new trophy'); await q.screenshot({ path: '/tmp/s/t-castle.png' }); await q.close(); await L.screenshot({ path: '/tmp/s/t-note.png' });
  await p.setViewport({ width: 390, height: 844 }); await p.bringToFront(); await p.reload(); await wait(1500); if (await p.$eval('#show', e => e.open)) { await wait(6000); await shot(p, 'phone-show'); await p.click('#close'); } await shot(p, 'phone');
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scrolling');
} catch (e) { ok(false, e.stack); }
await b.close(); process.exit();
