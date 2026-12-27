// A finished game as a paper pop-up: pieces stand up from the board, the last moves are played, the king falls.
// Everything is a pure function of time, so the screen, the picture and the clip all come from the same drawing.
import { Chess } from 'chess.js';
import { PIECES } from './pieces.js';

export const PAPER = {
  mate: { wall: '#d9422b', ray: '#e2553c', dark: '#a92a18', light: '#fbeee6', ink: '#fff6ef' },
  crown: { wall: '#2a55c4', ray: '#3a66d6', dark: '#1b3b93', light: '#eaf0fd', ink: '#f4f8ff' },
  nerve: { wall: '#f0b01f', ray: '#f7c13f', dark: '#b9790a', light: '#fff7e0', ink: '#221a06' },
  life: { wall: '#1f7a5c', ray: '#2b8c6b', dark: '#125140', light: '#e9f6ef', ink: '#f2fbf6' },
  legend: { wall: '#17181d', ray: '#24262e', dark: '#8a6a1d', light: '#f3e3b0', ink: '#f4dc94' },
};

const ease = x => 1 - (1 - x) ** 3, clamp = x => Math.max(0, Math.min(1, x)), mix = (a, b, x) => a + (b - a) * x;
const spring = x => x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.cos(x * 7.5) * (1 - x) ** 2.2;
const xy = sq => [sq.charCodeAt(0) - 97 + .5, +sq[1] - .5];

// ---- paper pieces ----

let sprites;
export function loadPieces() {
  return sprites ??= Promise.all(Object.entries(PIECES).map(async ([k, svg]) => {
    const img = new Image(), S = 220, P = 14;
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="0 0 45 45">${svg}</svg>`)}`;
    await img.decode();
    const make = () => Object.assign(document.createElement('canvas'), { width: S + 2 * P, height: S + 2 * P });
    const tint = color => { const c = make(), x = c.getContext('2d'); x.drawImage(img, P, P); x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, c.width, c.height); return c; };
    const blob = tint('#fffdf8'), edge = tint('#cfc8ba'), out = make(), x = out.getContext('2d');
    // The cut-out leaves a margin of paper around the piece, with a darker edge on one side.
    for (const [src, r, dx] of [[edge, 10, 4], [blob, 10, 0]]) for (let a = 0; a < 24; a++) x.drawImage(src, Math.cos(a * Math.PI / 12) * r + dx, Math.sin(a * Math.PI / 12) * r);
    x.drawImage(img, P, P);
    const shade = make(), y = shade.getContext('2d');
    y.drawImage(out, 0, 0); y.globalCompositeOperation = 'source-in'; y.fillStyle = '#000'; y.fillRect(0, 0, shade.width, shade.height);
    return [k, { out, shade }];
  })).then(Object.fromEntries);
}

// ---- the story of one trophy ----

const SHOW = 5; // half-moves played on stage

// The half-move that earned the trophy: a promotion is shown when it happens, anything else at the end.
function moment(id, moves, color) {
  const mine = i => (i % 2 === 0) === (color === 'w');
  const mark = { knightpromo: '=N', bishoppromo: '=B', rookpromo: '=R', factory: '=' }[id];
  if (!mark) return moves.length;
  const at = moves.map((s, i) => mine(i) && s.includes(mark) ? i + 1 : 0).filter(Boolean);
  return id === 'factory' ? at[2] : at.at(-1);
}

const crowd = n => Array.from({ length: n }, (_, i) => ['wP', i % 8 + .5, (i >> 3) + .5, .8]);
const STILL = {
  fullset: [['wP', 1, 3.2, 1], ['wN', 2.2, 3.7, 1.1], ['wB', 3.4, 3.2, 1.2], ['wR', 4.6, 3.7, 1.2], ['wQ', 5.8, 3.2, 1.35], ['wK', 7, 3.7, 1.45]],
  climb500: [['wP', 1.2, 2, .9], ['wN', 3, 3, 1.15], ['wR', 5, 4, 1.4], ['wQ', 6.9, 5, 1.8]],
  climb1000: [['wP', .8, 1.4, .8], ['wP', 2, 2, 1], ['wN', 3.2, 2.9, 1.2], ['wB', 4.5, 3.8, 1.5], ['wQ', 5.8, 4.9, 1.9], ['wK', 7.1, 6.2, 2.5]],
  games1k: [...crowd(32), ['wK', 4, 5.6, 2.2]], games10k: [...crowd(48), ['wQ', 2.8, 7, 2.2], ['wK', 5.2, 7, 2.4]],
  years5: [['wP', 1, 3.4, 1], ['wP', 2.5, 3.4, 1.15], ['wP', 4, 3.4, 1.3], ['wP', 5.5, 3.4, 1.45], ['wQ', 7, 3.6, 2]],
  day50: [...crowd(40), ['bN', 4, 6.4, 2.4]],
};

export function story(id, game) {
  if (STILL[id] || !game) {
    const actors = (STILL[id] || []).map(([kind, x, y, size], i) => ({ kind, x, y, size, at: .25 + i * (STILL[id].length > 20 ? .022 : .16), steps: [] }));
    const end = Math.max(1, ...actors.map(a => a.at)) + .5;
    return { id, side: 'w', actors, hit: end, length: end + 3.4, focus: [4, 3.6], near: 0, plies: [] };
  }
  const moves = game.moves.split(' '), key = moment(id, moves, game.color), from = Math.max(0, key - SHOW), c = new Chess();
  const actors = [];
  let on = {};
  const start = 1.35, beat = .62, plies = [];
  const place = () => { for (const row of c.board()) for (const p of row) if (p) { const [x, y] = xy(p.square); actors.push(on[p.square] = { kind: p.color + p.type.toUpperCase(), x, y, size: 1, steps: [] }); } };
  if (!from) place();
  for (let i = 0; i < key; i++) {
    const m = c.move(moves[i]);
    if (i + 1 === from) { place(); continue; }
    if (i < from) continue;
    const lastOne = i === key - 1, t = start + (i - from) * beat + (lastOne ? .45 : 0);
    plies.push({ t, last: lastOne });
    const taken = m.isEnPassant() ? m.to[0] + m.from[1] : m.to;
    if (m.captured) { on[taken].dies = t + .26; on[taken].away = m.color === game.color ? 1 : -1; delete on[taken]; }
    const go = (a, b) => { const p = on[a]; delete on[a]; on[b] = p; const [x, y] = xy(b); p.steps.push({ t, x, y }); return p; };
    const mover = go(m.from, m.to);
    if (m.promotion) mover.becomes = { t: t + .3, kind: m.color + m.promotion.toUpperCase() };
    if (m.isKingsideCastle()) go(`h${m.from[1]}`, `f${m.from[1]}`);
    if (m.isQueensideCastle()) go(`a${m.from[1]}`, `d${m.from[1]}`);
    if (lastOne) mover.hero = true;
  }
  const hit = plies.at(-1).t + .3, mate = c.isCheckmate(), hero = actors.find(a => a.hero);
  const king = actors.find(a => a.kind === `${game.color === 'w' ? 'b' : 'w'}K`);
  if (mate) king.falls = hit + .12;
  const place0 = a => { const s = a.steps.at(-1) || a; return [s.x, s.y]; };
  const [kx, ky] = place0(mate ? king : hero), [hx, hy] = place0(hero);
  actors.forEach(a => { a.at = .2 + Math.hypot(a.x - kx, a.y - ky) * .07; });
  // The camera ends close to the king, but keeps the piece that gives mate in the picture.
  const far = Math.max(Math.abs(kx - hx), Math.abs(ky - hy));
  return { id, side: game.color, actors, hit, length: hit + 3.6, focus: [mix(kx, hx, .4), mix(ky, hy, .4)], near: clamp((6.5 - far) / 5), plies };
}

// Sounds that go with the pictures: [seconds, name].
export const cues = s => [...s.actors.slice().sort((a, b) => a.at - b.at).filter((_, i) => i % 3 === 0).map(a => [a.at, 'pop']), ...s.plies.filter(p => !p.last).map(p => [p.t + .26, 'step']), [s.hit, 'slam'], [s.hit + .35, 'chord']];

// ---- drawing ----

const noise = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// Draws the stage into the box (bx, by, bw, bh) at time t.
export function drawStage(ctx, art, s, t, paper, [bx, by, bw, bh], { close = false } = {}) {
  const done = t - s.hit, flip = s.side === 'b' ? -1 : 1;
  const zoom = close ? 1 : ease(clamp((t - s.hit + 1.3) / 1.5)) * s.near, swing = close ? .16 : Math.sin(t * .55 + .6) * .13;
  const cx = mix(4, s.focus[0], zoom * .9), cy = mix(3.9, s.focus[1], zoom * .8);
  const pitch = .72, dist = mix(13, 9, zoom), f = Math.min(bw * 1.3, bh * 1.45), cp = Math.cos(pitch), sp = Math.sin(pitch), ca = Math.cos(swing), sa = Math.sin(swing);
  const shake = done > 0 && done < .5 && !close ? (1 - done / .5) ** 2 * bw * .012 : 0;
  const ox = bx + bw / 2 + Math.sin(t * 91) * shake, oy = by + bh * .56 + Math.cos(t * 77) * shake;
  const project = (x, y, z = 0) => {
    const u = (x - cx) * flip, v = (y - cy) * flip, a = u * ca - v * sa, b = u * sa + v * ca;
    const depth = dist + b * cp - z * sp, k = f / depth;
    return [ox + a * k, oy - (b * sp + z * cp) * k, k, depth];
  };
  const quad = (p, fill) => { ctx.fillStyle = fill; ctx.beginPath(); p.forEach((q, i) => ctx[i ? 'lineTo' : 'moveTo'](q[0], q[1])); ctx.closePath(); ctx.fill(); };

  // the card under the board, in three layers of paper
  const rise = close ? 1 : ease(clamp(t / .5));
  ctx.save();
  ctx.translate(0, (1 - rise) * bh * .7);
  const slab = (m, z, fill) => quad([project(-m, -m, z), project(8 + m, -m, z), project(8 + m, 8 + m, z), project(-m, 8 + m, z)], fill);
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = bw * .03; ctx.shadowOffsetY = bw * .02; slab(.55, -.5, paper.dark); ctx.restore();
  slab(.55, -.38, '#fffdf8'); slab(.42, -.2, paper.dark); slab(.28, -.02, '#fffdf8');
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) quad([project(c, r), project(c + 1.01, r), project(c + 1.01, r + 1.01), project(c, r + 1.01)], (r + c) % 2 ? paper.light : paper.square || paper.wall);

  const list = s.actors.map(a => {
    let { x, y } = a, z = 0;
    for (const st of a.steps) {
      const k = ease(clamp((t - st.t) / .3));
      if (t >= st.t) { z = Math.sin(Math.PI * k) * (a.hero && st === a.steps.at(-1) ? 1.5 : .5); x = mix(x, st.x, k); y = mix(y, st.y, k); }
    }
    return { a, x, y, z, p: project(x, y, z), floor: project(x, y) };
  }).sort((m, n) => (t > (m.a.falls ?? 1e9)) - (t > (n.a.falls ?? 1e9)) || n.floor[3] - m.floor[3]); // the fallen king lies in front

  if (s.focus && done > 0) for (const { a, floor } of list) if (a.falls) { // a ring on the floor where the king fell
    ctx.strokeStyle = paper.ink; ctx.globalAlpha = Math.max(0, 1 - done) * .8; ctx.lineWidth = bw * .008;
    ctx.beginPath(); ctx.ellipse(floor[0], floor[1], floor[2] * (.4 + done * 2.2), floor[2] * (.4 + done * 2.2) * .62, 0, 0, 7); ctx.stroke(); ctx.globalAlpha = 1;
  }

  const stand = close ? () => 1 : a => spring(clamp((t - a.at) / .55));
  for (const pass of ['shade', 'out']) for (const { a, p, floor } of list) {
    const kind = a.becomes && t >= a.becomes.t ? a.becomes.kind : a.kind, img = art[kind][pass];
    let up = stand(a), gone = a.dies ? clamp((t - a.dies) / .45) : 0, lean = 0;
    if (up <= 0 || gone >= 1) continue;
    if (a.falls && t > a.falls) lean = Math.min(1.42, ((t - a.falls) * 2.6) ** 2);
    if (a.becomes && t > a.becomes.t) up *= 1 + .5 * Math.max(0, 1 - (t - a.becomes.t) * 2.5);
    const size = p[2] * 1.3 * a.size;
    ctx.save();
    if (pass === 'shade') {
      ctx.globalAlpha = .2 * (1 - gone);
      ctx.translate(floor[0], floor[1]); ctx.transform(1, 0, .75, -.42, 0, 0); ctx.rotate(-lean * .6);
      ctx.scale(1, -up); ctx.scale(1, -1);
      ctx.drawImage(img, -size / 2, 0, size, size * .92);
    } else {
      ctx.translate(p[0] + gone * (a.away || 0) * bw * .3, p[1] - Math.sin(gone * 2.4) * bh * .16);
      ctx.rotate(gone * 3 * (a.away || 1) + lean);
      ctx.globalAlpha = 1 - gone ** 3;
      ctx.scale(1, up);
      ctx.drawImage(img, -size / 2, -size * .94, size, size);
    }
    ctx.restore();
  }
  ctx.restore();

  if (!close && done > 0 && done < 2.6) { // scraps of paper
    const colors = ['#fffdf8', paper.light, paper.dark, paper.ink];
    for (let i = 0; i < 90; i++) {
      const a = noise(i) * 6.283, v = (.35 + noise(i + 200) * .9) * bw * .62, px = ox + Math.cos(a) * v * (1 - Math.exp(-done * 2.4)), py = oy - bh * .1 + Math.sin(a) * v * .7 * (1 - Math.exp(-done * 2.4)) + done * done * bh * .16;
      ctx.save(); ctx.translate(px, py); ctx.rotate(noise(i + 400) * 6 + done * (noise(i + 500) - .5) * 9); ctx.scale(1, Math.cos(done * 6 + i));
      ctx.globalAlpha = clamp((2.6 - done) * 1.4); ctx.fillStyle = colors[i % 4]; const q = bw * (.008 + noise(i + 600) * .012); ctx.fillRect(-q, -q * .6, q * 2, q * 1.2); ctx.restore();
    }
  }
}

export function drawWall(ctx, W, H, paper, t, [x, y]) {
  ctx.fillStyle = paper.wall; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = paper.ray;
  const R = Math.hypot(W, H);
  for (let i = 0; i < 14; i++) { const a = i * Math.PI / 7 + t * .04; ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, R, a, a + Math.PI / 14); ctx.fill(); }
}

function lines(ctx, text, max) {
  const out = [''];
  for (const w of text.split(' ')) { const next = `${out.at(-1)} ${w}`.trim(); if (ctx.measureText(next).width > max && out.at(-1)) out.push(w); else out[out.length - 1] = next; }
  return out;
}

// The full poster: wall, title, stage, facts. `info` = { name, how, facts: [..], sign }
export function drawPoster(ctx, W, H, art, s, t, paper, info) {
  const tall = H > W, pad = Math.min(W, H) * .06, done = t - s.hit;
  const box = tall ? [0, H * .24, W, H * .56] : [W * .34, 0, W * .66, H];
  drawWall(ctx, W, H, paper, t, [box[0] + box[2] / 2, box[1] + box[3] * .55]);
  drawStage(ctx, art, s, t, paper, box);
  const show = ease(clamp((done - .1) / .35));
  if (show <= 0) return;
  ctx.save();
  if (!tall) { // a sheet of the same paper slides in under the words
    const e = W * .375 * show - (1 - show) * 30, cut = W * .035;
    for (const [d, fill] of [[14, 'rgba(0,0,0,.22)'], [7, '#fffdf8'], [0, paper.wall]]) { ctx.fillStyle = fill; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(e + cut + d, 0); ctx.lineTo(e - cut + d, H); ctx.lineTo(0, H); ctx.fill(); }
  }
  else { // here it comes up from below, under the facts
    const e = H - (pad * 2 + W * .042 * (info.facts.length * 1.4 + (info.sign ? 1.7 : 0))) * show, cut = H * .014;
    for (const [d, fill] of [[-16, 'rgba(0,0,0,.2)'], [-8, '#fffdf8'], [0, paper.wall]]) { ctx.fillStyle = fill; ctx.beginPath(); ctx.moveTo(0, e + cut + d); ctx.lineTo(W, e - cut + d); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill(); }
  }
  ctx.globalAlpha = show; ctx.fillStyle = paper.ink; ctx.textBaseline = 'alphabetic';
  const width = tall ? W - pad * 2 : W * .3, big = tall ? W * .125 : Math.min(W * .062, H * .13), small = tall ? W * .042 : Math.max(17, Math.min(W * .0165, 26));
  ctx.font = `600 ${big}px Plex`;
  const title = lines(ctx, info.name, width);
  let y = tall ? pad + big * .85 : H / 2 - (title.length * big * .98 + small * (info.facts.length * 1.45 + 2)) / 2 + big * .8;
  // the title lands like a stamp
  const k = 1 + (1 - show) * .5;
  ctx.save(); ctx.translate(pad, y); ctx.scale(k, k);
  title.forEach((l, i) => ctx.fillText(l, 0, i * big * .98)); ctx.restore();
  y += (title.length - 1) * big * .98 + small * 1.7;
  ctx.font = `400 ${small}px Plex`;
  for (const l of lines(ctx, info.how, width)) { ctx.fillText(l, pad, y); y += small * 1.35; }
  y = tall ? H - pad - (info.facts.length - 1) * small * 1.4 - (info.sign ? small * 1.7 : 0) : y + small * .9;
  info.facts.forEach((l, i) => { ctx.font = `${i ? 400 : 600} ${small}px Plex`; for (const part of lines(ctx, l, width)) { ctx.fillText(part, pad, y); y += small * 1.4; } });
  if (info.sign) { ctx.globalAlpha = show * .7; ctx.font = `400 ${small * .8}px Plex`; ctx.fillText(info.sign, pad, H - pad * .8); }
  ctx.restore();
}
