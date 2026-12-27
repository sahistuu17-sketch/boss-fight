import { load, replay, locate, draw, layout, cues, showTime } from './fight.js';
import { band, open } from './band.js';
import { recentLichess, recentChesscom, lichessById } from './recent.js';
import { liveGame } from './guard.js';
import { save } from './share.js';

const $ = id => document.getElementById(id), store = chrome.storage.local;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const KING = { w: 'The White King', b: 'The Black King' };
// Shown behind the first page: a queen sacrifice and a smothered mate.
const EXAMPLE = { id: 'example', color: 'b', score: 1, end: 'mate', theirs: 1664, moves: 'd4 Nf6 c4 e6 Nf3 Bb4+ Bd2 Qe7 a3 Bxd2+ Qxd2 b6 Nc3 Bb7 e3 O-O Be2 d5 O-O c5 cxd5 exd5 Rfd1 Rd8 Rac1 Nbd7 dxc5 Nxc5 Qc2 Rac8 Nd4 Nce4 Qb3 g6 Bb5 Nxf2 Kxf2 Ng4+ Kg1 Qxe3+ Kh1 Nf2+ Kg1 Nh3+ Kh1 Qg1+ Rxg1 Nf2#'.split(' ') };

let accounts = {}, me = '', games = [], art, sound = true, fight = null, frame = 0;

function el(tag, text, cls, ...kids) { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; e.append(...kids); return e; }
const button = (text, fn, cls) => { const b = el('button', text, cls); b.type = 'button'; b.addEventListener('click', fn); return b; };

// ---- drawing ----

function paint(canvas, s, T, info) {
  const k = Math.min(devicePixelRatio || 1, 1.5), w = Math.max(1, Math.round(canvas.clientWidth * k)), h = Math.max(1, Math.round(canvas.clientHeight * k)), v = { ...layout(w, h), calm }, x = canvas.getContext('2d');
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  const z = Math.max(w / v.W, h / v.H); // cover the canvas; the sides may be cut a little on tall screens
  const q = v.wide ? z : Math.min(w / v.W, h / v.H), dx = (w - v.W * q) / 2, dy = (h - v.H * q) / 2;
  x.setTransform(1, 0, 0, 1, 0, 0); if (dx > 1 || dy > 1) { x.fillStyle = '#17181d'; x.fillRect(0, 0, w, h); }
  x.setTransform(q, 0, 0, q, dx, dy); x.save(); x.beginPath(); x.rect(0, 0, v.W, v.H); x.clip(); draw(x, art, s, T, info, v); x.restore();
}

// ---- the show ----

const now = () => performance.now() / 1000;
const time = f => Math.min(f.s.length, f.playing ? f.T0 + (now() - f.at) * f.speed : f.T0);
function go(f, T, playing = f.playing) {
  f.T0 = Math.max(0, Math.min(f.s.length, T)); f.at = now(); f.playing = playing && f.T0 < f.s.length;
  $('play').textContent = f.playing ? 'Pause' : f.T0 >= f.s.length ? 'Watch again' : 'Play';
  if (f.playing && sound) f.band?.from(f.cues, f.T0, f.speed); else f.band?.stop();
}
const info = (g, shared) => ({ boss: `${KING[g.color === 'w' ? 'b' : 'w']}${g.theirs ? `, ${g.theirs}` : ''}`, me: shared || !g.rating ? 'You' : `You, ${g.rating}` });

function tick() {
  cancelAnimationFrame(frame);
  const f = fight; if (!f) return;
  const T = time(f), { cut } = locate(f.s, T), last = showTime(f.s, f.s.fin.F + .001);
  paint($('stage'), f.s, T, f.info);
  if (document.activeElement !== $('seek') || f.playing) $('seek').value = Math.round(T / f.s.length * 1000);
  if ($('skip').hidden !== !cut) $('skip').hidden = !cut;
  const over = T > last + 3.2; if (over !== f.over) { f.over = over; $('after').hidden = !over; }
  if (f.playing && T >= f.s.length) go(f, T, false);
  frame = requestAnimationFrame(tick);
}

async function enter(g) {
  $('note').textContent = '';
  if (!await gate()) return;
  leave();
  if (!$('arena').open) $('arena').showModal();
  $('after').hidden = true; $('speed').textContent = 'Speed 1×';
  const s = replay(g, Date.now() % 1e9), f = fight = { g, s, cues: cues(s), T0: 0, at: now(), playing: true, speed: 1, info: info(g) };
  $('marks').replaceChildren(...s.cuts.map(c => { const i = el('i'); i.style.left = `${c.T / s.length * 100}%`; return i; }));
  const next = games[games.findIndex(q => q.id === g.id) + 1], box = [button('Watch again', () => go(f, 0, true), 'go'), button('Other scenes', () => enter(g))]; if (next) box.push(button('Next game', () => enter(next)));
  $('after').replaceChildren(...box);
  go(f, 0); tick();
  $('stage').focus({ preventScroll: true });
  band().then(b => { if (fight !== f) return b.close(); f.band = b; go(f, time(f)); }).catch(e => console.debug('Boss Fight: no sound.', e));
}
function leave() {
  cancelAnimationFrame(frame);
  if (fight) { fight.band?.close(); fight = null; }
}

$('play').addEventListener('click', () => { const f = fight, T = time(f); go(f, T >= f.s.length ? 0 : T, !f.playing); });
$('seek').addEventListener('input', () => go(fight, $('seek').value / 1000 * fight.s.length));
$('speed').addEventListener('click', () => { const f = fight, T = time(f); f.speed = f.speed === 1 ? 2 : f.speed === 2 ? .5 : 1; $('speed').textContent = `Speed ${f.speed === .5 ? '½' : f.speed}×`; go(f, T); });
$('skip').addEventListener('click', () => { const { cut } = locate(fight.s, time(fight)); if (cut) go(fight, cut.T + cut.len); $('stage').focus({ preventScroll: true }); });
$('stage').addEventListener('click', () => { if (fight) $('play').click(); });
$('close').addEventListener('click', () => $('arena').close());
$('arena').addEventListener('close', leave);
$('arena').addEventListener('keydown', e => {
  if (!fight || e.target.matches('select,input') || e.altKey || e.ctrlKey || e.metaKey) return;
  const f = fight, T = time(f), stops = [0, ...f.s.cuts.map(c => c.T), showTime(f.s, f.s.fin.F - .6)];
  if (e.key === ' ' && e.target === $('stage')) $('play').click();
  else if (e.key === 'ArrowRight') go(f, stops.find(x => x > T + .1) ?? f.s.length); else if (e.key === 'ArrowLeft') go(f, stops.findLast(x => x < T - 1) ?? 0); else return;
  e.preventDefault();
});
document.addEventListener('visibilitychange', () => { if (document.hidden && fight?.playing && !fight.recording) go(fight, time(fight), false); });
$('sound').addEventListener('click', () => { sound = !sound; store.set({ sound }); soundLabel(); if (fight) go(fight, time(fight)); });
const soundLabel = () => { $('sound').textContent = sound ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', sound); };

// Thirty seconds from this moment, upright, with sound and without anybody's name.
$('clip').addEventListener('click', async () => {
  const f = fight, b = $('clip'), type = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t));
  let T = time(f); if (T >= f.s.length - 1) T = Math.max(0, f.s.length - 30);
  const long = Math.min(30, f.s.length - T), c = Object.assign(document.createElement('canvas'), { width: 1080, height: 1920 }), x = c.getContext('2d'), names = info(f.g, true), chunks = [];
  go(f, T, false); f.recording = true; b.disabled = true;
  try {
    const { ctx } = await open(), to = ctx.createMediaStreamDestination(), own = await band(to), v = layout(1080, 1920);
    draw(x, art, f.s, T, names, v);
    const rec = new MediaRecorder(new MediaStream([...c.captureStream(30).getVideoTracks(), ...to.stream.getAudioTracks()]), { mimeType: type, videoBitsPerSecond: 8e6 }), stopped = new Promise(r => { rec.onstop = r; });
    rec.ondataavailable = e => chunks.push(e.data); rec.start(); own.from(f.cues, T, 1);
    const t0 = now();
    // A timer keeps going when the page is in the background; frames on screen would not.
    await new Promise(r => { const timer = setInterval(() => { const t = now() - t0; draw(x, art, f.s, T + Math.min(t, long), names, v); b.textContent = `Making it, ${Math.max(0, Math.ceil(long - t))}`; if (t >= long || fight !== f) { clearInterval(timer); r(); } }, 33); });
    rec.stop(); await stopped; own.close();
    if (fight === f) save(new Blob(chunks, { type: type.split(';')[0] }), `boss-fight.${type.includes('mp4') ? 'mp4' : 'webm'}`);
  } catch (e) { console.debug('Boss Fight:', e); }
  f.recording = false; b.disabled = false; b.textContent = 'Save 30 s clip';
});

// ---- the lobby ----

// Shut while a live game is on, on either site.
async function gate() {
  let why = '';
  try { why = await liveGame({ lichess: [accounts.lichess, me], chesscom: [accounts.chesscom] }); } catch (e) { why = e.message; }
  if (why) $('note').textContent = $('problem').textContent = why;
  return !why;
}
const ENDS = { mate: 'by checkmate', time: 'on time', resign: 'by resignation', stalemate: 'stalemate' };
const ago = at => new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
function lobby() {
  $('ring').hidden = true; $('games').hidden = false;
  const later = [];
  $('cards').replaceChildren(...games.map(g => {
    const b = button(null, () => enter(g), 'fight'), c = el('canvas'), res = g.score === 1 ? 'Won' : g.score ? 'Draw' : 'Lost'; c.width = 480; c.height = 320; b.dataset.id = g.id;
    b.append(c, el('div', null, '', el('b', `${g.against}${g.theirs ? `, ${g.theirs}` : ''}`), el('span', `${res === 'Draw' ? 'Draw' : `${res} ${ENDS[g.end] || ''}`}, ${Math.ceil(g.moves.length / 2)} moves, ${g.speed}`), el('span', `${ago(g.at)} on ${g.id.includes('lichess') ? 'Lichess' : 'Chess.com'}`)), el('em', res, g.score === 1 ? 'won' : ''));
    later.push(() => { const s = replay(g, 1, false), v = layout(480, 320), x = c.getContext('2d'); x.scale(480 / v.W, 480 / v.W); draw(x, art, s, Math.max(3, s.fin.F - .9), info(g), v); });
    return b;
  }));
  const work = () => { later.shift()?.(); if (later.length) setTimeout(work, 15); }; work(); // one at a time, so that the page answers at once
}
async function read() {
  const list = [accounts.lichess && recentLichess(accounts.lichess), accounts.chesscom && recentChesscom(accounts.chesscom)].filter(Boolean), got = await Promise.allSettled(list), bad = got.filter(r => r.status === 'rejected');
  games = got.flatMap(r => r.value || []).sort((a, b) => b.at - a.at).slice(0, 40);
  if (!games.length) throw bad[0]?.reason || new Error('No finished games of standard chess were found there.');
  return bad[0]?.reason.message || '';
}
function welcome(problem = '') {
  $('ring').hidden = false; $('games').hidden = true; $('problem').textContent = problem;
  $('lichess').value = accounts.lichess || me || ''; $('chesscom').value = accounts.chesscom || '';
  const s = replay(EXAMPLE, 11), t0 = now(), c = $('hero');
  const show = () => { if ($('ring').hidden || $('arena').open) return; paint(c, s, calm ? 6 : 3 + (now() - t0) % (s.length - 3), info(EXAMPLE)); if (!calm) requestAnimationFrame(show); };
  show();
}
$('form').addEventListener('submit', async e => {
  e.preventDefault(); const next = { ...accounts, lichess: $('lichess').value.trim(), chesscom: $('chesscom').value.trim() };
  if (!next.lichess && !next.chesscom) { $('problem').textContent = 'Type at least one username.'; return; }
  const b = $('form').querySelector('button'); b.disabled = true; $('problem').textContent = 'Reading your last games.'; accounts = next;
  try { if (await gate()) { const bad = await read(); await store.set({ accounts }); lobby(); $('note').textContent = bad; } } catch (err) { $('problem').textContent = err.message; }
  b.disabled = false;
});
$('accounts').addEventListener('click', () => welcome());
async function byAddress(text, color) {
  const id = text.match(/(?:^|lichess\.org\/)([a-zA-Z0-9]{8})(?:[a-zA-Z0-9]{4})?(?:\/(white|black))?(?:[?#].*)?$/); if (!id) throw new Error('That is not the address of a Lichess game.');
  await enter(await lichessById(id[1], [accounts.lichess, me].filter(Boolean), color || id[2]));
}
$('link').addEventListener('submit', async e => { e.preventDefault(); $('note').textContent = 'Fetching the game.'; try { await byAddress($('address').value.trim()); } catch (err) { $('note').textContent = err.message; } });

(async () => {
  const [d] = await Promise.all([store.get(['accounts', 'sound', 'me', 'fightGame']), load().then(a => { art = a; }), document.fonts.load('600 40px Plex')]);
  accounts = d.accounts || {}; me = d.me || ''; sound = d.sound !== false; soundLabel(); store.remove('fightGame');
  if (d.fightGame) { welcome(); try { await byAddress(d.fightGame.id, d.fightGame.color); } catch (e) { $('problem').textContent = e.message; } }
  if (!accounts.lichess && !accounts.chesscom) { if (!d.fightGame) welcome(); return; }
  try { if (!await gate()) return welcome($('problem').textContent); const bad = await read(); lobby(); $('note').textContent = bad; } catch (e) { welcome(e.message); }
})();
