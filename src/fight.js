// Boss Fight: a finished game told as a fight.
// Everything on screen is a function of time, so that any moment can be shown again.
import { Chess } from 'chess.js';
import { PIECES } from './pieces.js';
import { SCENES, SPOTS, fits, scene, S as CARD } from './toon.js';
import { TAU, clamp, mix, ease, io, spring, noise } from './motion.js';
export const C = { wall: '#d9422b', ray: '#e2553c', dark: '#a92a18', light: '#fbeee6', paper: '#fffdf8', ink: '#17181d', gold: '#f0b01f', blue: '#2a55c4', green: '#1f7a5c' };
const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }, NAME = { p: 'Pawn', n: 'Knight', b: 'Bishop', r: 'Rook', q: 'Queen', k: 'King' };
// Two layouts: tall for clips and phones, wide for a computer screen.
const TALL = { W: 1080, H: 1920, oy: 1120, f: 1330, y: y => y, size: 1, card: [540, 1010, 1] };
const wide = W => ({ W, H: 1240, oy: 800, f: 1160, wide: true, y: y => 215 + (y - 330) * .66, size: .78, card: [W / 2, 640, .86] });
let W = 1080, H = 1920, V = TALL;
export const layout = (w, h) => w > h * .8 ? wide(Math.round(1240 * w / h)) : TALL;
const xy = s => [s.charCodeAt(0) - 97 + .5, +s[1] - .5];

// ---- paper cut-outs ----
const canvas = (w, h = w) => Object.assign(document.createElement('canvas'), { width: w, height: h });
async function cut(svg, S, rim, tint) {
  const img = new Image(), P = rim + 6, N = S + 2 * P;
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="0 0 45 45">${svg}</svg>`)}`;
  await img.decode();
  const fill = color => { const c = canvas(N), x = c.getContext('2d'); x.drawImage(img, P, P, S, S); x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, N, N); return c; };
  const out = canvas(N), x = out.getContext('2d');
  for (const [src, dx] of [[fill('#cfc8ba'), rim * .45], [fill(C.paper), 0]]) for (let a = 0; a < 40; a++) x.drawImage(src, Math.cos(a * TAU / 40) * rim + dx, Math.sin(a * TAU / 40) * rim);
  x.drawImage(tint ? fill(tint) : img, P, P, S, S);
  const shade = canvas(N), y = shade.getContext('2d'); y.drawImage(out, 0, 0); y.globalCompositeOperation = 'source-in'; y.fillStyle = '#000'; y.fillRect(0, 0, N, N);
  return { out, shade, P, S, N };
}
export async function load() {
  const art = {};
  for (const [k, svg] of Object.entries(PIECES)) art[k] = await cut(svg, 260, 12);
  const dark = PIECES.wK.replaceAll('#000', '@').replaceAll('#fff', C.ink).replaceAll('@', C.paper).replace('<path ', `<path stroke="${C.ink}" stroke-width="2.200" `);
  art.boss = { w: await cut(PIECES.wK, 900, 26), b: await cut(dark, 900, 26) };
  // The people in the stands: one shape, five colours, four moods.
  const body = '<circle cx="22.5" cy="14.5" r="11"/><path d="M8 44C8 31 14 25.500 22.500 25.500S37 31 37 44Z"/>', ink = `stroke="${C.ink}" stroke-width="1.7" stroke-linecap="round" fill="none"`;
  const FACE = {
    calm: `<circle cx="18.500" cy="13.500" r="1.500" fill="${C.ink}"/><circle cx="26.500" cy="13.500" r="1.500" fill="${C.ink}"/><path d="M19 19h7" ${ink}/>`,
    happy: `<path d="M16 14q2.300-3 4.600 0M24.400 14q2.300-3 4.600 0" ${ink}/><path d="M16.500 17.200h12a6 6 0 0 1-12 0z" fill="${C.ink}"/>`,
    angry: `<path d="M15.500 9.500l5 2.600M29.500 9.500l-5 2.600" ${ink}/><circle cx="18.700" cy="14" r="1.500" fill="${C.ink}"/><circle cx="26.300" cy="14" r="1.500" fill="${C.ink}"/><ellipse cx="22.500" cy="20" rx="3.200" ry="2.600" fill="${C.ink}"/>`,
    shock: `<circle cx="18.300" cy="13" r="2.300" fill="${C.paper}"/><circle cx="26.700" cy="13" r="2.300" fill="${C.paper}"/><circle cx="18.300" cy="13" r="1.100" fill="${C.ink}"/><circle cx="26.700" cy="13" r="1.100" fill="${C.ink}"/><ellipse cx="22.500" cy="20" rx="2" ry="2.700" fill="${C.ink}"/>`,
  };
  const MITT = '<path d="M14 40C9 30 9 17 15 10c3-4 6-2 6.500 1 3-5 8-3 7.500 2 4-2 7 1 6 6-1 9-5 15-8 21z"/>', DOWN = '<path d="M9 9h25c5 0 5 15 0 15H25l1.500 14c.500 5-7.500 6-9 1L14 24H9c-5 0-5-15 0-15z"/>';
  art.fans = await Promise.all([C.gold, '#5b86ea', '#3aa57f', C.light, '#f58a6b'].map(async c => {
    const f = {}; for (const m in FACE) f[m] = await cut(`<g fill="${c}">${body}</g>${FACE[m]}`, 170, 9);
    f.back = await cut(`<g fill="${c}">${body}</g><path d="M15 9q7-5 15 0" ${ink}/>`, 170, 9); f.mitt = await cut(`<g fill="${c}">${MITT}</g>`, 70, 6); f.down = await cut(`<g fill="${c}">${DOWN}</g>`, 80, 6); return f; }));
  art.tomato = await cut('<circle cx="22.500" cy="25" r="16" fill="#e8321c"/><path d="M22.500 13l-9-5 6 1 3-6 3 6 6-1z" fill="#1f7a5c" stroke="#1f7a5c" stroke-width="2"/>', 130, 7);
  art.splat = await cut('<path d="M22 6c4 0 3 7 7 8s8-5 11-1-5 7-4 11 7 6 4 10-8-1-12 1-3 8-7 8-3-7-7-9-9 3-11-1 5-6 5-10-7-7-4-11 8 2 12 1 2-7 6-7z" fill="#e8321c"/><circle cx="18" cy="21" r="2" fill="#ffc46b"/><circle cx="27" cy="26" r="2" fill="#ffc46b"/><circle cx="21" cy="30" r="1.600" fill="#ffc46b"/>', 160, 8);
  return art;
}

// ---- the script of the fight ----
function begin(me) {
  const c = new Chess(), s = { me, foe: me === 'w' ? 'b' : 'w', chess: c, actors: [], on: {}, ev: [], cuts: [], hp: { w: 0, b: 0 }, fin: null, length: 1e9 };
  for (const row of c.board()) for (const p of row) if (p) { const [x, y] = xy(p.square); s.actors.push(s.on[p.square] = { kind: p.color + p.type.toUpperCase(), x, y, steps: [], at: .35 + (p.color === me ? .25 : 0) + x * .05 }); s.hp[p.color] += VALUE[p.type]; }
  s.max = Math.max(s.hp.w, s.hp.b); s.full = { ...s.hp };
  return s;
}
// One move; `t` is when it starts, on the clock of the board.
function push(s, move, t, dur) {
  const m = s.chess.move(move), hit = t + dur * .9, i = s.ev.length, e = { i, t, dur, hit, m, mine: m.color === s.me, from: xy(m.from), to: xy(m.to) };
  const mv = (a, b) => { const p = s.on[a], [x, y] = xy(b); delete s.on[a]; s.on[b] = p; p.steps.push({ t, dur, x, y, how: m.captured ? m.piece : '' }); return p; };
  if (m.captured) { const at = m.isEnPassant() ? m.to[0] + m.from[1] : m.to, v = s.on[at]; v.dies = { t: hit, by: m.piece, dir: [e.to[0] - e.from[0], e.to[1] - e.from[1]] }; delete s.on[at]; s.hp[m.color === 'w' ? 'b' : 'w'] -= e.dmg = VALUE[m.captured]; e.say = `${NAME[m.piece]} takes ${NAME[m.captured].toLowerCase()}`; }
  e.hero = mv(m.from, m.to); if (m.isKingsideCastle()) mv(`h${m.from[1]}`, `f${m.from[1]}`); if (m.isQueensideCastle()) mv(`a${m.from[1]}`, `d${m.from[1]}`);
  if (m.promotion) { (e.hero.turns ??= []).push([hit, m.color + m.promotion.toUpperCase()]); s.hp[m.color] += VALUE[m.promotion] - 1; e.say = `Pawn becomes a ${NAME[m.promotion].toLowerCase()}`; }
  e.hp = { ...s.hp }; s.ev.push(e);
  return e;
}
const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// A cartoon for this capture: the ones seen least so far, and never the same place twice in a row.
function toon(s, e, random) {
  const { own, any } = fits(e.m.piece, e.m.captured), seen = id => s.cuts.filter(c => c.id === id).length, all = [...own, ...any].filter(id => id !== s.cuts.at(-1)?.id), least = Math.min(...all.map(seen)), fresh = all.filter(id => seen(id) === least), mine = fresh.filter(id => own.includes(id));
  const from = mine.length && random() < .6 ? mine : fresh; return { id: from[Math.floor(random() * from.length)], side: e.m.color, by: e.m.piece, took: e.m.captured, place: place(s, random) };
}
const place = (s, random) => { const last = s.cuts.at(-1)?.place ?? -1; let p; do p = Math.floor(random() * SPOTS); while (p === last); return p; };
const mateToon = (s, e, random) => ({ id: random() < .5 ? 'boot' : 'trap', side: e.m.color, by: 'k', took: 'k', mate: true, place: place(s, random) });
const addCut = (s, F, c) => { c.F = F; c.len = SCENES[c.id].length; c.T = F + s.cuts.reduce((n, x) => n + x.len, 0); s.cuts.push(c); };

// game: { moves: [san], color, score, end }. seed picks the cartoons: one for every capture and one for the mate.
export function replay(game, seed = 1, cartoons = true) {
  const s = begin(game.color), random = rng(seed), n = game.moves.length, mate = game.moves.at(-1).endsWith('#');
  let t = 3.05;
  for (let i = 0; i < n; i++) {
    const last = i === n - 1; if (last && mate) t += .35;
    const cap = game.moves[i].includes('x'), e = push(s, game.moves[i], t, last && mate ? .6 : cap ? .3 : .22); e.last = last && mate;
    if (e.dmg && cartoons) addCut(s, e.hit - .01, toon(s, e, random));
    t += e.dur + (last ? 0 : e.dmg >= 3 ? .8 : e.dmg ? .5 : .24);
  }
  finish(s, game.score, mate ? 'mate' : game.end, mate ? s.ev.at(-1).hit : t + .3);
  if (mate && cartoons) addCut(s, s.fin.F - .01, mateToon(s, s.ev.at(-1), random));
  s.length = s.fin.F + s.cuts.reduce((n, x) => n + x.len, 0) + 5.5;
  return s;
}
function finish(s, score, how, F) {
  s.fin = { F, how, win: score === 1, draw: score === .5 };
  if (!s.fin.draw) { const loser = s.fin.win ? s.foe : s.me, king = s.actors.find(a => a.kind === loser + 'K'); king.falls = F + .1; s.hp[loser] = 0; s.fin.loser = loser; const p = king.steps.at(-1) || king; s.fin.at = [p.x, p.y]; }
}

// Where the board is at a moment of the show: its clock stands still during a cartoon.
export function locate(s, T) {
  let off = 0;
  for (const c of s.cuts) { if (T < c.T) break; if (T < c.T + c.len) return { F: c.F, cut: c, l: T - c.T }; off += c.len; }
  return { F: T - off, cut: null, l: 0 };
}
export const showTime = (s, F) => F + s.cuts.reduce((n, c) => n + (c.F < F ? c.len : 0), 0);

// ---- drawing ----
const PITCH = .74;
export function draw(ctx, art, s, T, info, view = TALL) {
  V = view; W = V.W; H = V.H;
  const at = locate(s, T), { cut, l } = at, { ev } = s, flip = s.me === 'b' ? -1 : 1, t = at.F;
  const past = ev.filter(e => e.hit <= t), cur = ev.findLast(e => e.t <= t), fin = s.fin, end = fin ? at.F - fin.F : -1, won = fin?.win, lost = fin && !fin.win && !fin.draw, mate = fin?.how === 'mate';
  const { wall, ray, dark } = C;
  // The camera flies in, and leans towards a king that falls.
  let cx = 4, cy = 4, dist = 13.4; let yaw = 0; if (T < 2.7 && !V.calm) { const k = 1 - io(clamp(T / 2.7)); dist = 13.4 + 21 * k ** 1.3; yaw = -1.9 * k; }
  if (end > 1.6 && !V.calm) { const k = io(clamp((end - 1.6) / 2.2)); dist = mix(dist, 17, k); yaw = Math.sin((end - 1.6) * .45) * .5 * k; }
  if (mate) { const z = io(clamp((t - ev.at(-1).t + .6) / .6)) * (1 - io(clamp((end - .5) / 1))); cx = mix(cx, mix(4, fin.at?.[0] ?? 4, .5), z); cy = mix(cy, mix(4, fin.at?.[1] ?? 4, .5), z); dist = mix(dist, 11, z); }
  let shake = 0; for (const e of past) { const last = e === ev.at(-1) && mate; if (e.dmg || last) { const d = t - e.hit, L = last ? 1.1 : .32; if (d < L) shake = Math.max(shake, (1 - d / L) ** 2 * (last ? 34 : e.dmg >= 3 ? 20 : 7)); } }
  { const d = T - 1.15; if (d > 0 && d < .4) shake = (1 - d / .4) ** 2 * 26; }
  const quiet = mate && end < 0 ? clamp((t - ev.at(-1).t + .4) / .4) : 0;
  if (V.calm) shake = 0; const swing = V.calm ? 0 : Math.sin(T * .5) * .05 + yaw, cp = Math.cos(PITCH), sp = Math.sin(PITCH), ca = Math.cos(swing), sa = Math.sin(swing), { f } = V, ox = W / 2 + Math.sin(T * 91) * shake, oy = V.oy + Math.cos(T * 77) * shake;
  const project = (x, y, z = 0) => { const u = (x - cx) * flip, v = (y - cy) * flip, a = u * ca - v * sa, b = u * sa + v * ca, d = dist + b * cp - z * sp, k = f / d; return [ox + a * k, oy - (b * sp + z * cp) * k, k, d]; };
  const poly = (p, fill) => { ctx.fillStyle = fill; ctx.beginPath(); p.forEach((q, i) => ctx[i ? 'lineTo' : 'moveTo'](q[0], q[1])); ctx.closePath(); ctx.fill(); };
  const far = y => flip > 0 ? 8 + y : -y; // y squares behind the far edge

  // above the stadium
  ctx.fillStyle = dark; ctx.fillRect(0, 0, W, H); ctx.fillStyle = wall; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8 + T * .03, m = V.y(500); ctx.beginPath(); ctx.moveTo(ox, m); ctx.arc(ox, m, 2600, a, a + Math.PI / 16); ctx.fill(); }

  // the mood of the crowd
  let cheer = clamp(1 - T / 2.5) * .5 + .1, face = T < 2.6 ? 'happy' : 'calm', hands = T < 2.2 ? 1 : 0;
  for (const e of past) { const d = t - e.hit; if (e.dmg && d < (e.dmg >= 3 ? 1.1 : .55)) { cheer = Math.max(.1, clamp(1 - d) * (e.dmg >= 3 ? .8 : .4)); face = e.mine ? 'happy' : e.dmg >= 3 ? 'shock' : 'calm'; hands = e.mine && e.dmg >= 3 ? 1 : 0; } }
  if (cut) { cheer = .7; face = 'happy'; hands = l > cut.len * .6 ? 1 : 0; }
  if (quiet && end < 0) { cheer = 0; face = 'shock'; hands = 0; }
  if (end > 0) { cheer = won ? 1.25 : fin.draw ? .3 : .55; face = lost ? 'angry' : 'happy'; hands = lost ? -1 : 1; if (lost && end > 4.4) { cheer = .2; face = 'calm'; hands = 0; } }
  const lean = quiet * .16, sign = end > .3 && !(lost && end > 4.4) ? spring(clamp((end - .3) / .4)) : 0, says = won ? ['Bravo!', 'Wow!', 'Bravo!'] : fin?.draw ? ['Phew!', 'Hmm.', 'Again!'] : ['Boo!', 'Booo!', 'Oh no!'];
  stadium();
  // A round stadium of paper: floor, barrier, seven rows of people all the way round, an outer wall with flags and floodlights.
  function stadium() {
    const R0 = 8.7, ROWS = 7, TOP = R0 + ROWS * .98, SEG = 44, step = r => [R0 + r * .98, .55 + r * .98], ring = (a, R, z) => project(4 + Math.cos(a) * R, 4 + Math.sin(a) * R, z), near = 2.6, items = [];
    const quad = (q, fill, d, more) => { if (q.every(p => p[3] > near)) items.push([d ?? Math.max(...q.map(p => p[3])), () => { poly(q, fill); more?.(q); }]); }, rowA = '#8f2212';
    // the floor, with the same rays as the walls
    for (let i = 0; i < 40; i++) { const a = i * TAU / 40, b = (i + 1.04) * TAU / 40, q = [project(4, 4), ring(a, R0, 0), ring(b, R0, 0)]; if (q.every(p => p[3] > near)) poly(q, i % 2 ? wall : ray); else { const m = [ring(a, 5.5, 0), ring(b, 5.5, 0)]; if (m.every(p => p[3] > .8)) poly([q[0], ...m], i % 2 ? wall : ray); } }
    for (let i = 0; i < SEG; i++) {
      const a = i * TAU / SEG, b = (i + 1.03) * TAU / SEG, wallAt = (R, z0, z1, fill, more, d) => quad([ring(a, R, z0), ring(b, R, z0), ring(b, R, z1), ring(a, R, z1)], fill, d, more);
      wallAt(R0 - .15, 0, .62, i % 4 < 2 ? C.ink : C.paper);
      for (let r = 0; r < ROWS; r++) { const [R, z] = step(r), up = step(r + 1); quad([ring(a, R, z), ring(b, R, z), ring(b, up[0], z), ring(a, up[0], z)], r % 2 ? rowA : dark); if (r < ROWS - 1) wallAt(up[0], z, up[1], r % 2 ? dark : rowA, q => { ctx.strokeStyle = C.paper; ctx.lineWidth = Math.max(1, q[2][2] * .05); ctx.beginPath(); ctx.moveTo(q[3][0], q[3][1]); ctx.lineTo(q[2][0], q[2][1]); ctx.stroke(); }); }
      const zt = step(ROWS - 1)[1]; wallAt(TOP, 0, zt + .5, i % 2 ? dark : rowA); wallAt(TOP, zt + .5, zt + 1.1, C.paper);
      if (i % 2 === 0) { const p = ring(a, TOP, zt + 1), q = ring(a, TOP, zt + 2.9); if (p[3] > near && q[3] > near) items.push([p[3], () => { const w = Math.sin(T * 5 + i) * .12, l = q[2] * 1.25; ctx.strokeStyle = C.paper; ctx.lineWidth = q[2] * .09; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); poly([q, [q[0] + l, q[1] + l * (.28 + w)], [q[0], q[1] + l * .56]], [C.gold, C.paper, C.blue][i / 2 % 3]); }]); }
      if (i % 11 === 5) { const p = ring(a, TOP + .6, 0), q = ring(a, TOP + .6, 13), c = project(4, 4, 0); if (p[3] > near && q[3] > near) items.push([p[3] - .2, () => { ctx.strokeStyle = C.ink; ctx.lineWidth = q[2] * .22; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); const u = q[2]; ctx.fillStyle = 'rgba(255,243,200,.13)'; ctx.beginPath(); ctx.moveTo(q[0] - u, q[1]); ctx.lineTo(q[0] + u, q[1]); ctx.lineTo(c[0] + c[2] * 5, c[1]); ctx.lineTo(c[0] - c[2] * 5, c[1]); ctx.fill(); ctx.fillStyle = C.ink; ctx.fillRect(q[0] - u * 1.3, q[1] - u * .8, u * 2.6, u * 1.6); ctx.fillStyle = '#fff3c8'; for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.arc(q[0] + (k % 3 - 1) * u * .8, q[1] + (k < 3 ? -.38 : .38) * u, u * .3, 0, TAU); ctx.fill(); } }]); }
    }
    const big = past.findLast(e => e.dmg >= 3), wave = big && end < 0 ? t - big.hit : 9;
    for (let r = 0; r < ROWS; r++) { const [R, z] = step(r), n = Math.round(TAU * (R + .45) / 1.02);
      for (let i = 0; i < n; i++) {
        const id = i * 13 + r * 71, a = (i + r % 2 * .5) / n * TAU, seat = ring(a, R + .45, z); if (seat[3] < 3.4 || seat[0] < -170 || seat[0] > W + 170 || seat[1] < -60 || seat[1] > H + 320) continue;
        items.push([seat[3] - .3, () => {
          const wait = noise(id + 2) * .35, on = !(end > 0 && end < wait), away = Math.abs(((a / TAU * 6 - wave * 4) % 6 + 6) % 6 - 3), up = wave < 1.5 && !V.calm ? clamp(1 - (3 - away) * 1.6) * .5 : 0, hop = V.calm ? 0 : Math.max(up, Math.abs(Math.sin(T * (7 + noise(id) * 4) + noise(id + 9) * 6)) * cheer * (.4 + noise(id + 5) * .7) * (hands < 0 ? .35 : 1));
          const x = 4 + Math.cos(a) * (R + .45), y = 4 + Math.sin(a) * (R + .45), p = project(x, y, z + hop), g = art.fans[Math.floor(noise(id + 3) * 5)], sz = p[2] * 1.36 * spring(clamp((T - noise(id) * .3 + .2) / .4)), behind = seat[3] < dist - 4.6; if (sz <= 0) return;
          ctx.save(); ctx.translate(p[0], p[1] + sz * .05); ctx.rotate(Math.sin(T * (hands < 0 ? 11 : 6) + id) * .1 * cheer + (p[0] < ox ? 1 : -1) * lean * .5); ctx.drawImage(g[behind ? 'back' : on ? face : 'shock'].out, -sz / 2, -sz, sz, sz);
          if (sz > 16 && on && hands > 0 && noise(id + 7) < .8) { const gap = Math.abs(Math.sin(T * (12 + noise(id + 4) * 5) + id)) * sz * .22, m = sz * .42; for (const h of [-1, 1]) { ctx.save(); ctx.translate(h * (gap + m * .16), -sz * (behind ? .95 : .34)); ctx.scale(h, 1); ctx.rotate(-.35 - gap / sz); ctx.drawImage(g.mitt.out, -m * .3, -m * .5, m, m); ctx.restore(); } }
          if (sz > 16 && on && hands < 0 && noise(id + 7) < .7) { const m = sz * .5, h = i % 2 ? 1 : -1; ctx.save(); ctx.translate(h * sz * .4, -sz * .5 + Math.sin(T * 13 + id) * sz * .12); ctx.scale(h, 1); ctx.drawImage(g.down.out, -m / 2, -m / 2, m, m); ctx.restore(); }
          ctx.restore();
          if (sign && noise(id + 11) > .9 && !behind && Math.abs(p[0] - ox) > (V.wide ? 260 : 200)) { const word = says[Math.floor(noise(id + 12) * 3)]; ctx.save(); ctx.translate(p[0], p[1] - sz * 1.02); ctx.rotate(Math.sin(T * 7 + id) * .12); const q = sign * clamp(p[2] / 66, .4, 1.4); ctx.scale(q, q); ctx.font = '600 46px Plex'; const w = ctx.measureText(word).width + 28; ctx.fillStyle = C.ink; ctx.fillRect(-4, -4, 8, 50); ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(-w / 2 + 5, -51, w, 56); ctx.fillStyle = won ? C.gold : C.paper; ctx.fillRect(-w / 2, -56, w, 56); ctx.fillStyle = C.ink; ctx.textAlign = 'center'; ctx.fillText(word, 0, -14); ctx.restore(); }
        }]);
      } }
    items.sort((a, b) => b[0] - a[0]); for (const [, f] of items) f();
  }

  const crown = project(mix(4, cx, .8), far(.9)); boss(ctx, art.boss[s.foe], s, T, t, crown, past, end, quiet, project(0, 0)[2]);
  if (quiet) { ctx.fillStyle = `rgba(23,10,8,${.58 * quiet})`; ctx.fillRect(0, 0, W, H); }

  // the board
  const rise = 1, slab = (m, z, fill) => poly([project(-m, -m, z), project(8 + m, -m, z), project(8 + m, 8 + m, z), project(-m, 8 + m, z)], fill);
  ctx.save(); ctx.translate(0, (1 - rise) * 900);
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = 34; ctx.shadowOffsetY = 20; slab(.5, -.5, dark); ctx.restore(); slab(.5, -.38, C.paper); slab(.38, -.2, dark); slab(.24, -.02, C.paper);
  const mark = end > 1.6 && won ? null : cur, is = (a, c, r) => Math.floor(a[0]) === c && Math.floor(a[1]) === r;
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    const lit = mark && (is(mark.from, c, r) || is(mark.to, c, r)), dk = (r + c) % 2 === 0;
    poly([project(c, r), project(c + 1.01, r), project(c + 1.01, r + 1.01), project(c, r + 1.01)], lit ? dk ? '#eaa513' : '#ffd35c' : dk ? wall : C.light);
  }
  const ribbon = (a, b, k, color, w = .13) => { const q = [mix(a[0], b[0], k), mix(a[1], b[1], k)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, nx = -uy * w, ny = ux * w; poly([project(a[0] + nx, a[1] + ny), project(q[0] + nx, q[1] + ny), project(q[0] - nx, q[1] - ny), project(a[0] - nx, a[1] - ny)], color); if (w > .13) poly([project(q[0] + ux * .34, q[1] + uy * .34), project(q[0] + nx * 2.4, q[1] + ny * 2.4), project(q[0] - nx * 2.4, q[1] - ny * 2.4)], color); };
  if (cur && (cur.dmg || cur.last)) { ctx.globalAlpha = .9 * clamp(1 - (t - cur.hit - .5) / .4); ribbon(cur.from, cur.to, ease(clamp((t - cur.t) / cur.dur)), cur.mine ? C.ink : C.paper); ctx.globalAlpha = 1; }
  for (const e of past) if (e.dmg >= 3 || e.last) { const d = (t - e.hit) / .5; if (d < 1) { const p = project(...e.to); ctx.strokeStyle = C.paper; ctx.globalAlpha = 1 - d; ctx.lineWidth = 12 * (1 - d) + 2; ctx.beginPath(); ctx.ellipse(p[0], p[1], p[2] * (.4 + d * 2.4), p[2] * (.3 + d * 1.6), 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; } }

  // the pieces
  const items = s.actors.map(a => {
    let { x, y } = a, z = 0, rot = 0, sx = 1;
    for (const st of a.steps) if (t >= st.t) {
      const raw = clamp((t - st.t) / st.dur), k = st.how === 'r' ? raw ** 2.2 : st.how === 'b' ? raw ** 1.6 : io(raw);
      x = mix(x, st.x, k); y = mix(y, st.y, k);
      z = Math.sin(Math.PI * Math.min(1, raw)) * (st.how === 'n' ? 2.1 : st.how === 'r' || st.how === 'b' ? .05 : .4);
      if (raw < 1) { if (st.how === 'q') sx = Math.cos(raw * TAU * 2); if (st.how === 'b') rot = .35 * Math.sign((st.x - a.x) * flip || 1); if (st.how === 'r') rot = Math.sin(T * 60) * .05; if (st.how === 'p') rot = Math.sin(raw * Math.PI) * .4 * flip; }
    }
    return { a, x, y, z, rot, sx, p: project(x, y, z), floor: project(x, y) };
  }).sort((m, n) => (t > (m.a.falls ?? 1e9)) - (t > (n.a.falls ?? 1e9)) || n.floor[3] - m.floor[3]);
  for (const pass of ['shade', 'out']) for (const { a, x, y, p, floor, rot, sx } of items) {
    const g = art[a.turns?.findLast(k => t >= k[0])?.[1] ?? a.kind], up = a.at < 0 ? 1 : spring(clamp((T - a.at) / .5)), d = a.dies ? t - a.dies.t : -1; if (up <= 0) continue;
    const size = p[2] * 1.32, img = g[pass];
    if (pass === 'shade') { if (d > 0) continue; ctx.save(); ctx.globalAlpha = .22; ctx.translate(floor[0], floor[1]); ctx.transform(1, 0, .75, -.42, 0, 0); ctx.scale(1, up); ctx.drawImage(img, -size / 2, 0, size, size * .92); ctx.restore(); continue; }
    if (d > 0) { die(ctx, img, a.dies, d, project, x, y, size, flip); continue; }
    let tip = 0; if (a.falls && t > a.falls) tip = Math.min(1.42, ((t - a.falls) * 2.6) ** 2);
    ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(rot + tip); ctx.scale(Math.abs(sx) < .08 ? .08 : sx, up); ctx.drawImage(img, -size / 2, -size * .94, size, size); ctx.restore();
  }
  if (lost && end > .4) for (let i = 0; i < 17; i++) { // the stands throw tomatoes
    const d = (end - .5 - noise(i + 30) * 2.3) / .55; if (d < 0) continue;
    const to = [clamp(fin.at[0] + (noise(i + 40) - .55) * 6.5, .3, 7.7), clamp(fin.at[1] + noise(i + 60) * 4.2, .2, 7)], fx = noise(i + 80) * 14 - 3, k = Math.min(1, d);
    const p = project(mix(fx, to[0], k), mix(far(2.5), to[1], k), Math.sin(Math.PI * k) * 3.2 + (1 - k) * 2);
    ctx.save(); ctx.translate(p[0], p[1]); if (d < 1) { ctx.rotate(d * 9 + i); const q = p[2] * .62; ctx.drawImage(art.tomato.out, -q / 2, -q / 2, q, q); } else { const q = p[2] * .95 * spring(clamp((d - 1) * 2)); ctx.scale(1, .7); ctx.rotate(i); ctx.drawImage(art.splat.out, -q / 2, -q / 2, q, q); } ctx.restore();
  }
  ctx.restore();
  for (const e of past) if (e.dmg && t - e.hit < .9) { // the damage, on a paper tag
    const d = t - e.hit, p = project(e.to[0], e.to[1], 1.4 + ease(clamp(d / .7)) * 1.1), k = spring(clamp(d / .3)) * (e.dmg >= 9 ? 1.7 : e.dmg >= 3 ? 1.25 : .9), w = 118;
    ctx.save(); ctx.globalAlpha = clamp((.9 - d) * 5); ctx.translate(clamp(p[0], 120, W - 120), p[1]); ctx.rotate((noise(e.i) - .5) * .3); ctx.scale(k, k);
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(-w / 2 + 6, -44 + 8, w, 88); ctx.fillStyle = e.mine ? C.gold : C.paper; ctx.fillRect(-w / 2, -44, w, 88); ctx.fillStyle = e.mine ? C.ink : C.wall; ctx.font = '600 76px Plex'; ctx.textAlign = 'center'; ctx.fillText(`−${e.dmg}`, 0, 26); ctx.restore();
  }
  if (end > 0 && won) confetti(ctx, end);
  hud(ctx, s, T, t, info, past, cur, end, cut, l);
  if (cut) card(ctx, cut, l, project(...ev.find(e => e.hit > cut.F)?.to || fin.at || [4, 4]));
  if (mate && end >= 0 && end < .12) { ctx.fillStyle = `rgba(255,253,248,${1 - end / .12})`; ctx.fillRect(0, 0, W, H); }
}

// A cartoon opens from its square, on a card in front of the board, and closes again like an old film.
function card(ctx, cut, l, from) {
  const k = Math.min(ease(clamp(l / .38)), ease(clamp((cut.len - l) / .3))); if (k <= .01) return;
  const [x, y, z] = V.card, R = CARD * .74 * k, a = clamp(k * 1.6), X = mix(from[0], x, a), Y = mix(from[1], y, a), n = CARD * z / 2;
  ctx.fillStyle = `rgba(23,24,29,${.45 * k})`; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.translate(X, Y); ctx.rotate(-.012); const frame = () => { ctx.beginPath(); if (k > .97) ctx.rect(-n, -n, n * 2, n * 2); else { ctx.arc(0, 0, R * z, 0, TAU); } };
  if (k > .97) { ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(-n - 4, -n + 6, n * 2 + 26, n * 2 + 26); ctx.fillStyle = C.paper; ctx.fillRect(-n - 14, -n - 14, n * 2 + 28, n * 2 + 28); }
  ctx.save(); frame(); ctx.clip(); ctx.translate(-n, -n); ctx.scale(z, z); scene(ctx, cut.id, cut.side, cut.side === 'w' ? 'b' : 'w', l, cut.by, cut.took, cut.place); ctx.restore();
  if (k <= .97) { ctx.save(); ctx.beginPath(); ctx.rect(-n - 14, -n - 14, n * 2 + 28, n * 2 + 28); ctx.clip(); frame(); ctx.strokeStyle = C.paper; ctx.lineWidth = 16; ctx.stroke(); ctx.restore(); }
  ctx.restore();
}

// Every piece captures in its own way.
function die(ctx, img, { by, dir }, d, project, x, y, size, flip) {
  const p = project(x, y), sx = Math.sign(dir[0] * flip) || 1, l = Math.hypot(...dir) || 1;
  ctx.save();
  if (by === 'n') { const k = d < .5 ? .1 : .1 * clamp((.8 - d) / .3); if (k > 0) { ctx.translate(p[0], p[1]); ctx.scale(1.55 + Math.min(d, .2), k); ctx.drawImage(img, -size / 2, -size * .94, size, size); } } // flattened
  else if (by === 'b') { if (d < .85) { // sliced
    for (const h of [-1, 1]) { ctx.save(); ctx.globalAlpha = clamp((.85 - d) * 5); ctx.translate(p[0] + h * d * 210, p[1] + d * d * 380 - (h < 0 ? d * 130 : 0)); ctx.rotate(h * d * 1.5); ctx.beginPath(); const b = size; if (h < 0) { ctx.moveTo(-b, -b * 1.4); ctx.lineTo(b * .75, -b * 1.4); ctx.lineTo(-b * .75, b * .5); ctx.lineTo(-b, b * .5); } else { ctx.moveTo(b * .75, -b * 1.4); ctx.lineTo(b, -b * 1.4); ctx.lineTo(b, b * .5); ctx.lineTo(-b * .75, b * .5); } ctx.clip(); ctx.drawImage(img, -size / 2, -size * .94, size, size); ctx.restore(); }
    if (d < .22) { ctx.translate(p[0], p[1] - size * .45); ctx.rotate(-.9); ctx.fillStyle = C.paper; const L = size * 2.1, w = 26 * (1 - d / .22); ctx.beginPath(); ctx.moveTo(-L, 0); ctx.lineTo(0, -w); ctx.lineTo(L, 0); ctx.lineTo(0, w); ctx.fill(); } } }
  else if (by === 'q') { // torn to shreds
    for (let i = 0; i < 46; i++) { const a = noise(i) * TAU + d * 5, r = (1 - Math.exp(-d * 4)) * (90 + noise(i + 50) * 260), q = 9 + noise(i + 90) * 17; ctx.save(); ctx.globalAlpha = clamp((.9 - d) * 3); ctx.translate(p[0] + Math.cos(a) * r, p[1] - size * .4 + Math.sin(a) * r * .6 + d * d * 260); ctx.rotate(d * 9 + i); ctx.fillStyle = [C.paper, C.ink, C.gold, C.light][i % 4]; ctx.fillRect(-q, -q * .6, q * 2, q * 1.2); ctx.restore(); } }
  else { const v = by === 'r' ? 10.5 : 5, k = d * v, z = d * (by === 'r' ? 5 : 6) - d * d * 6, q = project(x + dir[0] / l * k * .6, y + dir[1] / l * k * .6, Math.max(z, -1)); // knocked away; a rook hits harder
    ctx.globalAlpha = clamp((1 - d) * 4); ctx.translate(q[0] + sx * k * 40, q[1]); ctx.rotate(sx * d * (by === 'r' ? 15 : 7)); const g = size * (1 + d * (by === 'r' ? 1.1 : .2)); if (d < 1) ctx.drawImage(img, -g / 2, -g * .6, g, g); }
  ctx.restore();
}

const CRACKS = [[[14, 13], [17, 17], [14.5, 21], [18, 25]], [[33, 14], [29.5, 18], [31, 22], [27.5, 26]], [[22.5, 11.6], [21, 16], [24, 20], [22, 25], [23.5, 28]], [[10, 17], [13, 21], [11.5, 25], [14, 29]], [[36, 19], [33, 23], [34.5, 27], [31, 31]], [[13, 38], [16, 34], [19, 36], [22, 31]]];
function boss(ctx, g, s, T, t, p, past, end, quiet, unit) {
  const inT = clamp((T - .75) / .4), up = inT ? 1 - (1 - inT) ** 2 : 0; if (!up) return;
  const black = s.foe === 'b', won = s.fin?.win, laugh = s.fin && !won && !s.fin.draw && end > .15; if (!won) end = -1;
  const hp = past.at(-1)?.hp[s.foe] ?? s.full[s.foe], hurt = past.findLast(e => e.mine && (e.dmg || e.last)), bit = past.findLast(e => !e.mine && e.dmg); let dh = hurt ? t - hurt.hit : 9, db = bit ? t - bit.hit : 9; 
  const size = p[2] * 8.9, k = size / g.S, S = v => v * g.S / 45, stage = clamp(1 - hp / s.max);
  const eat = laugh ? .55 + Math.abs(Math.sin(T * 9)) * .45 : db < .7 && bit.dmg >= 3 ? Math.abs(Math.sin(db * 14)) * clamp(1 - db / .7) : 0, jolt = dh < .4 ? (1 - dh / .4) ** 2 : 0, fear = quiet > .5 && won && end < 0 ? 1 : 0;
  const face = x => {
    x.save(); x.translate(g.P, g.P);
    const dead = end >= 0, mad = dh < .45, col = black ? C.paper : C.ink, back = black ? C.ink : C.paper;
    for (const h of [-1, 1]) { x.save(); x.translate(S(22.5 + h * 8.6), S(21)); x.scale(h, 1);
      if (laugh) { x.strokeStyle = col; x.lineWidth = S(1.5); x.lineCap = 'round'; x.beginPath(); x.arc(0, S(1.6), S(3), Math.PI * 1.08, Math.PI * 1.92); x.stroke(); }
      else if (dead || mad) { x.strokeStyle = col; x.lineWidth = S(1.3); x.lineCap = 'round'; x.beginPath(); if (dead) { x.moveTo(-S(2.4), -S(2.4)); x.lineTo(S(2.4), S(2.4)); x.moveTo(S(2.4), -S(2.4)); x.lineTo(-S(2.4), S(2.4)); } else { x.moveTo(S(2.8), -S(2.4)); x.lineTo(-S(2), 0); x.lineTo(S(2.8), S(2.4)); } x.stroke(); }
      else { x.fillStyle = col; x.beginPath(); if (fear) x.arc(0, 0, S(3.5), 0, TAU); else { x.moveTo(-S(3.2), S(.3)); x.lineTo(S(3.6), -S(3)); x.quadraticCurveTo(S(4), S(3.4), 0, S(2.9)); x.quadraticCurveTo(-S(3), S(2.4), -S(3.2), S(.3)); } x.fill(); x.fillStyle = fear ? back : db < .8 ? C.gold : C.wall; x.beginPath(); x.arc(fear ? 0 : h * Math.sin(T * 1.3) * S(.7), S(fear ? 1.2 : .7), S(fear ? 1 : 1.25), 0, TAU); x.fill(); }
      x.restore(); }
    // the mouth, over the band of the crown
    x.translate(S(22.5), S(33.2)); const open = S(dead ? 2.6 : fear ? 1.6 : 1.5 + eat * 3), w = S(fear ? 2.6 : 7.6);
    x.fillStyle = black ? '#8f2212' : col; if (black) { x.strokeStyle = C.paper; x.lineWidth = S(.8); } x.beginPath(); x.ellipse(0, 0, w, open + S(1), 0, 0, TAU); x.fill(); if (black) x.stroke();
    if (!fear) { x.fillStyle = '#fffdf8'; for (let i = -3; i <= 3; i++) for (const h of [-1, 1]) { const q = i * S(1.9), e = Math.sqrt(1 - (q / w) ** 2) * (open + S(1)); x.beginPath(); x.moveTo(q - S(.85), h * e); x.lineTo(q + S(.85), h * e); x.lineTo(q, h * (e - S(1.7))); x.fill(); } }
    x.restore();
    x.save(); x.translate(g.P, g.P); x.lineJoin = 'round'; for (const [i, c] of CRACKS.entries()) { const a = clamp((stage * 1.7 - i * .15) * 6); if (!a) continue; for (const [w, color] of [[1.1, black ? C.paper : C.ink], [.45, C.wall]]) { x.strokeStyle = color; x.lineWidth = S(w) * a; x.beginPath(); c.forEach((q, j) => x[j ? 'lineTo' : 'moveTo'](S(q[0]), S(q[1]))); x.stroke(); } } x.restore();
  };
  const c = g.c ??= canvas(g.N), x = c.getContext('2d'); x.clearRect(0, 0, g.N, g.N); x.drawImage(g.out, 0, 0); face(x);
  if (jolt > .3 && end < .2) { x.save(); x.globalCompositeOperation = 'source-atop'; x.fillStyle = `rgba(240,176,31,${jolt * .7})`; x.fillRect(0, 0, g.N, g.N); x.restore(); }
  const w = g.N * k, base = p[1] + 40 + (1 - up) * 900;
  ctx.save(); ctx.translate(p[0] + Math.sin(T * 70) * jolt * 30 + (fear ? Math.sin(T * 55) * 5 : 0), base); ctx.scale(1 + eat * .05, 1 + Math.sin(T * 2.4) * .012 - jolt * .06 + (end < 0 ? eat * .06 : 0)); if (laugh) ctx.translate(0, -Math.abs(Math.sin(T * 9)) * 24); ctx.rotate(Math.sin(T * 1.1) * .018);
  ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = 26; ctx.shadowOffsetX = 14; ctx.shadowOffsetY = 10;
  if (end < .15) ctx.drawImage(c, -w / 2, -w * .95, w, w);
  else { const d = end - .15; for (const h of [-1, 1]) { // torn in two
    ctx.save(); ctx.translate(h * d * 230, d * d * 520); ctx.rotate(h * d * .75); ctx.beginPath(); const T = -w, z = 9; ctx.moveTo(h * w, T); for (let i = 0; i <= z; i++) ctx.lineTo((i % 2 ? 1 : -1) * w * .045, T + (w * 1.1) * i / z); ctx.lineTo(h * w, w * .1); ctx.closePath(); ctx.clip(); ctx.drawImage(c, -w / 2, -w * .95, w, w); ctx.restore(); } }
  ctx.restore();
}

function confetti(ctx, d) {
  const colors = [C.paper, C.gold, C.blue, C.green, C.ink, C.light];
  for (let i = 0; i < 260; i++) { const side = i % 2 ? 1 : -1, a = -1.2 - noise(i) * .8, v = (900 + noise(i + 200) * 1500) * H / 1920, e = 1 - Math.exp(-d * 1.7), x = W / 2 + side * (W / 2 + 20) - side * v * .62 * e * noise(i + 700) * W / 1080, y = H * .78 + Math.sin(a) * v * e + d * d * 170; ctx.save(); ctx.translate(x + Math.sin(d * 3 + i) * 24, y); ctx.rotate(i + d * (noise(i + 500) - .5) * 10); ctx.scale(1, Math.cos(d * 7 + i)); ctx.fillStyle = colors[i % 6]; const q = 9 + noise(i + 600) * 15; ctx.fillRect(-q, -q * .6, q * 2, q * 1.2); ctx.restore(); }
}

const LAST = {
  win: { mate: ['Checkmate', 'You beat the boss.'], resign: ['The boss gives up', 'You beat him.'], time: ['Time is up', 'The boss was too slow.'], other: ['You win', 'The boss is gone.'] },
  loss: { mate: ['Checkmate', 'The boss wins this one.'], resign: ['You resigned', 'The boss wins this one.'], time: ['Out of time', 'The boss wins this one.'], other: ['You lose', 'The boss wins this one.'] },
};
function hud(ctx, s, T, t, info, past, cur, end, cut, l) {
  const { fin } = s, top = s.max;
  const value = c => { let v = s.full[c], slow = v; for (const e of past) { v = e.hp[c]; slow = mix(slow, v, ease(clamp((t - e.hit - .25) / .5))); } if (end > 0 && fin.loser === c) { slow = mix(slow, 0, ease(clamp((end - .3) / .6))); v = 0; } return [v, slow]; };
  const bar = (c, x, y, w, h, show) => {
    const [v, slow] = value(c), fill = clamp((show - .3) / .7), px = u => w * Math.min(1, u / top) * fill;
    ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.fillRect(x, y + 4, w + 16, h + 16); ctx.fillStyle = C.paper; ctx.fillRect(x - 8, y - 8, w + 16, h + 16); ctx.fillStyle = C.ink; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = C.paper; ctx.fillRect(x, y, px(slow), h); ctx.fillStyle = c === s.foe ? C.gold : '#4c8be8'; ctx.fillRect(x, y, px(v), h);
    ctx.fillStyle = C.ink; for (let i = 3; i < top; i += 3) ctx.fillRect(x + w * i / top - 1.5, y, 3, h);
  };
  const text = (str, x, y, size, color, align = 'left', weight = 600) => { ctx.font = `${weight} ${size}px Plex`; ctx.textAlign = align; ctx.fillStyle = color; ctx.fillText(str, x, y); };
  const strip = (y, h, tilt, fill) => { for (const [d, c] of [[14, 'rgba(0,0,0,.22)'], [0, C.paper], [-8, fill]]) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, y + tilt + (d < 0 ? 8 : 0)); ctx.lineTo(W, y - tilt + (d < 0 ? 8 : 0)); ctx.lineTo(W, y - tilt + h + d); ctx.lineTo(0, y + tilt + h + d); ctx.fill(); } };
  const a = ease(clamp((T - 1.25) / .5)), foe = value(s.foe)[0], mine = value(s.me)[0];
  if (a) {
    ctx.save(); ctx.translate(0, (a - 1) * 330);
    if (V.wide) { strip(-20, 116, 0, C.ink); text(info.boss, 40, 62, 40, C.paper); const x = 500; bar(s.foe, x, 30, W - x - 130, 34, clamp((T - 1.5) / 1.1)); text(`${foe}`, W - 40, 62, 44, C.gold, 'right'); }
    else { strip(-20, 268, 0, C.ink); text(info.boss, 60, 150, 62, C.paper); text(`${foe}`, W - 60, 150, 62, C.gold, 'right'); bar(s.foe, 60, 178, W - 120, 40, clamp((T - 1.5) / 1.1)); }
    ctx.restore(); ctx.save(); ctx.translate(0, (1 - a) * 500);
    if (V.wide) { strip(H - 92, 130, 0, C.ink); text(info.me || 'You', 40, H - 30, 40, C.paper); const x = 500; bar(s.me, x, H - 60, W - x - 130, 28, clamp((T - 1.7) / 1)); text(`${mine}`, W - 40, H - 30, 44, '#8db8ff', 'right'); }
    else { strip(1560, 420, 10, C.ink); text(info.me || 'You', 60, 1660, 54, C.paper); text(`${mine}`, W - 60, 1660, 54, '#8db8ff', 'right'); bar(s.me, 60, 1684, W - 120, 30, clamp((T - 1.7) / 1)); }
    ctx.restore();
  }
  const big = (str, y, size, k, fill, ink, tilt = -.035) => { size *= V.size; ctx.save(); ctx.translate(W / 2, V.y(y)); ctx.rotate(tilt); ctx.scale(k, k); ctx.font = `600 ${size}px Plex`; let w = ctx.measureText(str).width; if (w > W * .86) { size *= W * .86 / w; ctx.font = `600 ${size}px Plex`; w = ctx.measureText(str).width; } w += size * .5; ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(-w / 2 + 12, -size * .84 + 16, w, size * 1.12); ctx.fillStyle = fill; ctx.fillRect(-w / 2, -size * .84, w, size * 1.12); text(str, 0, 0, size, ink, 'center'); ctx.restore(); };
  if (cut) return;
  const now = cur?.say ? cur : past.findLast(e => e.say);
  if (now && end < 0) { const d = t - now.t, k = spring(clamp(d / .28)); if (d < 1.1) big(now.say, 1500, 66, k || .001, now.mine ? C.gold : C.paper, now.mine ? C.ink : C.wall, -.018); }
  const show = (a, d = .35, x = T) => spring(clamp((x - a) / d)) || .001;
  if (T < 2.95) { const out = 1 - ease(clamp((T - 2.65) / .3)); if (T > 1.1) big('Boss fight', 1310, 190, show(1.1) * out || .001, C.gold, C.ink); }
  if (end > .35) { const [one, two] = fin.draw ? ['Draw', 'Nobody falls today.'] : LAST[fin.win ? 'win' : 'loss'][fin.how] || LAST[fin.win ? 'win' : 'loss'].other;
    big(one, fin.win ? 1290 : 1010, 150, show(.35, .35, end), fin.win ? C.gold : C.paper, fin.win ? C.ink : C.wall); if (end > 1.1) big(two, fin.win ? 1420 : 1130, 60, show(1.1, .35, end), fin.win ? C.paper : C.ink, fin.win ? C.ink : C.paper); }
}

// What there is to hear: [time of the show, name, loudness, how long (for loops)]
export function cues(s) {
  const out = [], T = F => showTime(s, F), HIT = { p: 'thump', n: 'squash', b: 'slash', r: 'cannon', q: 'whirl', k: 'thump' };
  out.push([.05, 'clap', .35], [.2, 'intro', .8], [1.15, 'cannon', .5]);
  // One piece of music from the first move to the last, softer behind the cartoons. A mate has its own.
  const segs = []; let from = 3; for (const c of s.cuts) { segs.push([from, c.T, .62]); if (!c.mate) segs.push([c.T, c.T + c.len, .27]); from = c.T + c.len; out.push([c.T, `toon-${c.id}`, .85]); }
  segs.push([from, T(s.fin.F), .62]); let at = 0; for (const [a, b, gain] of segs) if (b - a > .05) { out.push([a, 'fight', gain, b - a + .12, at]); at += b - a; }
  for (const e of s.ev) { if (e.last) continue; const t = T(e.hit + .001); out.push(e.dmg ? [t, HIT[e.m.piece], e.dmg > 1 ? .55 : .32] : [t, 'thump', .16]); if (e.dmg >= 3) out.push([t + .04, e.mine ? 'cheer' : 'gasp', .28]); }
  const f = T(s.fin.F + .001); if (s.fin.how === 'mate') out.push([f, 'cannon', .9]);
  out.push([f + .1, s.fin.draw ? 'draw' : s.fin.win ? 'win' : 'loss', .9]); if (s.fin.win) out.push([f + .1, 'roar', .45], [f + .3, 'applause', .6]); else if (!s.fin.draw) out.push([f + .2, 'boo', .55], ...[.9, 1.3, 1.9, 2.4].map(d => [f + d, 'squash', .2])); else out.push([f + .3, 'clap', .3]);
  return out.sort((a, b) => a[0] - b[0]);
}
