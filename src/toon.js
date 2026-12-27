// Cartoon scenes for captures, shown over the board during a fight. All characters are drawn here, by hand, in code.
import { clamp, mix, ease, io, spring, noise, TAU } from './motion.js';
export const S = 1080;
const INK = '#1b1a1f', SKIN = '#f6c79b', GOLD = '#f2b52c', seg = (u, a, b) => clamp((u - a) / (b - a)), G = 860;
const SUIT = { w: { cloth: '#fbfaf5', trim: GOLD, dim: '#dfe3e8', cape: '#c9d6ea', hair: '#b06a35', boot: '#8a5a34' }, b: { cloth: '#3a3b47', trim: GOLD, dim: '#282932', cape: '#6b2f4a', hair: '#2a2730', boot: '#4b3a33' } };

// ---- pen ----
let c;
const pen = (fill, w = 7) => { if (fill) { c.fillStyle = fill; c.fill(); } if (w) { c.strokeStyle = INK; c.lineWidth = w; c.lineJoin = c.lineCap = 'round'; c.stroke(); } };
const path = d => new Path2D(d), draw = (d, fill, w = 7) => { const p = path(d); if (fill) { c.fillStyle = fill; c.fill(p); } if (w) { c.strokeStyle = INK; c.lineWidth = w; c.lineJoin = c.lineCap = 'round'; c.stroke(p); } };
const oval = (x, y, rx, ry, fill, w = 7, rot = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); pen(fill, w); };
const tube = (pts, w, fill) => { c.lineJoin = c.lineCap = 'round'; for (const [d, col] of [[14, INK], [0, fill]]) { c.strokeStyle = col; c.lineWidth = w + d; c.beginPath(); pts.length === 3 ? (c.moveTo(...pts[0]), c.quadraticCurveTo(...pts[1], ...pts[2])) : pts.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...p)); c.stroke(); } };
const at = (x, y, rot, fn, sx = 1, sy = 1) => { c.save(); c.translate(x, y); c.rotate(rot); c.scale(sx, sy); fn(); c.restore(); };
const shadow = (x, r, a = .2) => { c.fillStyle = `rgba(20,20,40,${a})`; c.beginPath(); c.ellipse(x, G + 8, r, r * .16, 0, 0, TAU); c.fill(); };

function eyes(mood, x, y, gap, s = 1) {
  for (const h of [-1, 1]) { const X = x + h * gap;
    if (mood === 'shock') { oval(X, y, 17 * s, 20 * s, '#fff', 5); oval(X + 3, y + 1, 6 * s, 7 * s, INK, 0); }
    else if (mood === 'shut') { c.beginPath(); c.moveTo(X - 11 * s, y); c.lineTo(X + 11 * s, y); pen(null, 6 * s); }
    else if (mood === 'happy') { c.beginPath(); c.arc(X, y + 5 * s, 11 * s, Math.PI * 1.1, Math.PI * 1.9); pen(null, 6 * s); }
    else if (mood === 'dizzy') { for (const q of [1, -1]) { c.beginPath(); c.moveTo(X - 9 * s, y - 9 * s * q); c.lineTo(X + 9 * s, y + 9 * s * q); pen(null, 6 * s); } }
    else { oval(X, y, 7 * s, 9 * s, INK, 0); if (mood === 'angry') { c.beginPath(); c.moveTo(X - 14 * s, y - (h > 0 ? 14 : 24) * s); c.lineTo(X + 14 * s, y - (h > 0 ? 24 : 14) * s); pen(null, 8 * s); } }
  }
}
const crown = (x, y, k = 1, rot = 0) => at(x, y, rot, () => { draw('M-62 0L-72 -74L-34 -40L0 -92L34 -40L72 -74L62 0Q0 16 -62 0Z', GOLD); for (const [a, b, f] of [[-72, -78, '#d9422b'], [0, -96, '#3f7ad6'], [72, -78, '#d9422b']]) oval(a, b, 9, 9, f, 5); draw('M-62 -2Q0 14 62 -2L60 -20Q0 -4 -60 -20Z', '#ffd566', 5); }, k, k);
const sword = (x, y, rot, k = 1) => at(x, y, rot, () => { draw('M-13 -26L-13 -250L0 -286L13 -250L13 -26Z', '#dfe8f2'); draw('M0 -30L0 -262', null, 4); draw('M-48 -36H48V-16H-48Z', GOLD); draw('M-10 -16H10V32H-10Z', '#9a3b2e'); oval(0, 40, 13, 13, GOLD); }, k, k);
const legs = (phase, swing, gap, len, w, color, boot) => { for (const h of [1, -1]) { const a = Math.sin(phase + (h < 0 ? Math.PI : 0)) * swing, lift = Math.max(0, Math.cos(phase + (h < 0 ? Math.PI : 0))) * swing * len * .5, fx = h * gap + Math.sin(a) * len * .9, fy = -10 - lift; tube([[h * gap * .8, -len - 14], [fx, fy - 12]], w, color); draw(`M${fx - w * .7} ${fy + 8}V${fy - 20}H${fx + w * .6}Q${fx + w * 1.7} ${fy - 14} ${fx + w * 1.7} ${fy + 8}Z`, boot); } };

// ---- the cast; the origin is between the feet, everyone looks right ----
function king(o) {
  const s = SUIT[o.side], bob = Math.abs(Math.sin(o.phase || 0)) * (o.swing || 0) * 16; legs(o.phase || 0, o.swing || 0, 34, 56, 30, s.dim, s.boot);
  at(0, -bob, o.lean || 0, () => {
    draw(`M-60 -262Q-150 -150 ${-150 - (o.blow || 0) * 60} ${-52 - (o.blow || 0) * 40}L-40 -44Z`, s.cape);
    if (o.back) { tube([[-54, -226], o.back[0], o.back[1]], 42, s.cloth); oval(...o.back[1], 24, 24, SKIN); }
    draw('M-66 -258Q0 -292 66 -258L104 -52Q0 -24 -104 -52Z', s.cloth); draw('M-104 -52Q0 -24 104 -52L98 -84Q0 -56 -98 -84Z', o.side === 'w' ? '#e8eaee' : '#f5f1e6', 6); for (const x of [-70, -28, 18, 62]) oval(x, -62 + Math.abs(x) * -.1, 4, 7, INK, 0);
    draw('M-81 -160Q0 -138 81 -160L85 -136Q0 -114 -85 -136Z', s.trim, 6); oval(0, -138, 17, 15, '#ffe08a', 5);
    // head
    at(8, -334, o.nod || 0, () => {
      if (!o.bare) crown(-2, -46, 1, -.03); if (o.second) crown(-2, -112 - o.second * 1, 1, .06);
      oval(0, 0, 70, 68, SKIN); oval(-58, 6, 13, 17, SKIN, 6); eyes(o.face, 20, -16, 24); 
      if (o.face !== 'angry' && o.face !== 'shock') for (const h of [-1, 1]) { c.beginPath(); c.moveTo(20 + h * 24 - 12, -42); c.quadraticCurveTo(20 + h * 24, -50, 20 + h * 24 + 12, -42); c.strokeStyle = s.hair; c.lineWidth = 9; c.stroke(); }
      draw('M-72 -2Q-84 88 -10 122Q22 136 46 112Q88 74 70 -2Q60 22 24 24Q-34 26 -72 -2Z', s.hair); 
      if (o.face === 'shock') oval(24, 54, 15, 19, '#7c1b1b', 5); else if (o.face === 'happy') draw('M2 46Q24 72 48 46Z', '#7c1b1b', 5);
      const m = o.stache || 0; at(24, 24, 0, () => { for (const h of [-1, 1]) at(0, 0, h * m, () => draw(`M0 -4Q${h * 26} -18 ${h * 46} 4Q${h * 60} 18 ${h * 72} -2Q${h * 66} 34 ${h * 34} 26Q${h * 10} 20 0 6Z`, s.hair, 6)); });
      oval(30, 4, 17, 14, '#f2b184', 6);
    });
    if (o.blade !== undefined && o.front) sword(...o.front[1], o.blade); if (o.front) { tube([[52, -226], o.front[0], o.front[1]], 42, s.cloth); oval(...o.front[1], 25, 25, SKIN); }
  });
}
function queen(o) {
  const s = SUIT[o.side], hair = o.side === 'w' ? '#e9a93a' : '#3b2a3f', bob = Math.abs(Math.sin(o.phase || 0)) * (o.swing || 0) * 18, f = Math.sin((o.phase || 0) * 1) * (o.swing || 0) * 16; legs(o.phase || 0, o.swing || 0, 30, 60, 22, SKIN, '#d9422b');
  at(0, -bob, o.lean || 0, () => {
    draw(`M-30 -372Q${-120 - f} -340 ${-150 - f - (o.blow || 0) * 40} ${-200 - (o.blow || 0) * 50}Q-100 -214 -40 -236Z`, hair);
    if (o.back) { tube([[-34, -244], o.back[0], o.back[1]], 26, SKIN); oval(...o.back[1], 19, 19, SKIN); }
    draw(`M-42 -268Q0 -286 42 -268L34 -184Q${120 + f} -120 ${124 + f} -48Q0 -14 ${-124 + f} -48Q-120 -120 -34 -184Z`, s.cloth); draw(`M${124 + f} -48Q0 -14 ${-124 + f} -48L${-120 + f} -76Q0 -44 ${120 + f} -76Z`, s.trim, 6); draw('M-35 -196Q0 -182 35 -196L36 -174Q0 -160 -36 -174Z', s.trim, 6);
    at(6, -330, o.nod || 0, () => {
      draw('M-66 10Q-84 -70 0 -76Q82 -70 64 10Z', hair); oval(4, 2, 58, 58, SKIN); draw('M-58 -4Q-50 -64 14 -62Q62 -54 62 -8Q30 -40 -10 -34Q-40 -28 -58 -4Z', hair);
      at(2, -58, 0, () => { draw('M-50 4L-56 -46L-28 -22L0 -62L28 -22L56 -46L50 4Q0 16 -50 4Z', GOLD); oval(0, -64, 9, 9, '#d9422b', 5); oval(-56, -48, 7, 7, '#3f7ad6', 4); oval(56, -48, 7, 7, '#3f7ad6', 4); });
      eyes(o.face, 20, -2, 21, .9); if (o.face !== 'happy') for (const h of [-1, 1]) { c.beginPath(); c.moveTo(20 + h * 21 + h * 8, -8); c.lineTo(20 + h * 21 + h * 17, -15); pen(null, 4); }
      for (const x of [-10, 48]) { c.fillStyle = 'rgba(224,80,70,.35)'; c.beginPath(); c.arc(x, 20, 10, 0, TAU); c.fill(); }
      if (o.face === 'happy') draw('M6 24Q22 44 38 24Z', '#c22f2f', 5); else draw('M10 30Q22 22 34 30Q22 38 10 30Z', '#c22f2f', 4);
    });
    if (o.blade !== undefined && o.front) sword(...o.front[1], o.blade, .95); if (o.front) { tube([[34, -244], o.front[0], o.front[1]], 26, SKIN); oval(...o.front[1], 20, 20, SKIN); }
  });
}
function pawn(o) {
  const s = SUIT[o.side], bob = Math.abs(Math.sin(o.phase || 0)) * (o.swing || 0) * 14; legs(o.phase || 0, o.swing || 0, 24, 42, 22, s.dim, s.boot);
  at(0, -bob, o.lean || 0, () => {
    if (o.back) { tube([[-34, -146], o.back[0], o.back[1]], 26, s.cloth); oval(...o.back[1], 17, 17, SKIN); }
    draw('M-44 -168Q0 -186 44 -168L56 -46Q0 -30 -56 -46Z', s.cloth); draw('M-51 -94Q0 -78 51 -94L53 -74Q0 -58 -53 -74Z', '#9a6b3c', 6); oval(0, -76, 11, 11, GOLD, 5);
    at(4, -222, o.nod || 0, () => { oval(0, 0, 58, 56, SKIN); draw('M-62 -6Q-62 -78 0 -80Q62 -78 62 -6Q0 -26 -62 -6Z', o.side === 'w' ? '#cfd8e3' : '#5d6272'); oval(0, -82, 11, 11, o.side === 'w' ? '#cfd8e3' : '#5d6272', 6); eyes(o.face, 16, 6, 20, .9); oval(24, 20, 8, 7, '#f2b184', 4); if (o.face === 'shock') oval(18, 40, 9, 11, '#7c1b1b', 4); else if (o.face === 'happy') draw('M4 32Q18 48 32 32Z', '#7c1b1b', 4); else { c.beginPath(); c.moveTo(8, 38); c.lineTo(28, 38); pen(null, 5); } });
    if (o.front) { tube([[34, -146], o.front[0], o.front[1]], 26, s.cloth); oval(...o.front[1], 17, 17, SKIN); o.hold?.(...o.front[1]); }
  });
}
// A horse, looking left. graze: 0 head up, 1 head in the grass.
function horse(o) {
  const s = SUIT[o.side], coat = o.side === 'w' ? '#fbfaf5' : '#4a4b59', mane = o.side === 'w' ? '#c9a26a' : '#23232c', hoof = '#2a2730', k = Math.sin((o.phase || 0)) * (o.swing || 0);
  for (const [x, d] of [[-82, k], [96, -k]]) { tube([[x + 26, -150], [x + 26 + d * 40, -24]], 30, s.dim); draw(`M${x + 8 + d * 40} 0V-26H${x + 46 + d * 40}V0Z`, hoof); }
  draw(`M138 -240Q${206 + Math.sin(o.t * 5) * 14} -230 ${188 + Math.sin(o.t * 5) * 22} -110Q150 -140 132 -196Z`, mane);
  const g = o.graze || 0, hx = mix(-196, -214, g), hy = mix(-372, -84, g); 
  draw(`M-150 -170Q-164 -262 -60 -262H92Q160 -258 152 -168Q146 -112 80 -112H-86Q-140 -112 -150 -170Z`, coat);
  draw(`M-44 -258Q${mix(-96, -110, g)} ${mix(-330, -262, g)} ${hx + 52} ${hy - 34}L${hx - 6} ${hy + 50}Q${mix(-156, -190, g)} ${mix(-250, -150, g)} -136 -150Z`, coat);
  draw(`M-34 -262Q${mix(-70, -90, g)} ${mix(-400, -290, g)} ${hx + 60} ${hy - 58}L${hx + 34} ${hy - 26}Q${mix(-110, -120, g)} ${mix(-330, -250, g)} -78 -236Z`, mane);
  at(hx, hy, mix(0, -.5, g) + (o.nod || 0), () => { draw('M20 -58L30 -98L56 -60Z', coat); draw('M56 -52Q58 6 14 26Q-30 58 -86 44Q-108 22 -88 -4Q-44 -22 -14 -54Q22 -72 56 -52Z', coat); draw('M-86 42Q-108 22 -88 -4Q-66 -8 -58 14Q-56 40 -86 42Z', o.side === 'w' ? '#f2d6c4' : '#6a6b7c', 6); oval(-84, 12, 5, 6, INK, 0);
    if (o.face === 'shock') { oval(2, -24, 16, 19, '#fff', 5); oval(-2, -22, 6, 7, INK, 0); } else if (o.face === 'dizzy') { for (const q of [1, -1]) { c.beginPath(); c.moveTo(-9, -24 - 10 * q); c.lineTo(11, -24 + 10 * q); pen(null, 6); } } else if (o.face === 'shut') { c.beginPath(); c.moveTo(-10, -22); c.lineTo(12, -22); pen(null, 6); } else oval(2, -24, 7, 9, INK, 0);
    if (o.face === 'shock' || o.face === 'dizzy') draw('M-70 44Q-54 30 -38 42Q-52 66 -70 44Z', '#d96a6a', 5); if (g > .5 && o.chew !== undefined) for (const i of [0, 1, 2]) { c.beginPath(); c.moveTo(-92, 30); c.lineTo(-122 - i * 5, 12 + i * 18 + Math.sin(o.t * 14) * 5); c.strokeStyle = '#3f8f4f'; c.lineWidth = 8; c.stroke(); } });
  draw('M-52 -266Q20 -254 74 -264L84 -172Q16 -156 -58 -172Z', o.side === 'w' ? '#3f7ad6' : '#a83248'); draw('M-54 -190Q16 -172 82 -190L84 -172Q16 -156 -58 -172Z', GOLD, 5);
  for (const [x, d] of [[-118, -k], [62, k]]) { tube([[x + 26, -146], [x + 26 + d * 40, -24]], 32, coat); draw(`M${x + 6 + d * 40} 0V-26H${x + 48 + d * 40}V0Z`, hoof); }
}
function bishop(o) {
  const s = SUIT[o.side], sash = o.side === 'w' ? '#7a4fa8' : '#c9822f', bob = Math.abs(Math.sin(o.phase || 0)) * (o.swing || 0) * 14; legs(o.phase || 0, o.swing || 0, 28, 46, 24, s.dim, s.boot);
  at(0, -bob, o.lean || 0, () => {
    if (o.back) { tube([[-42, -218], o.back[0], o.back[1]], 34, s.cloth); oval(...o.back[1], 20, 20, SKIN); }
    draw('M-50 -246Q0 -274 50 -246L84 -44Q0 -20 -84 -44Z', s.cloth); draw('M-22 -258L-34 -36L-8 -30L0 -230L8 -30L34 -36L22 -258Z', sash, 6);
    at(4, -304, o.nod || 0, () => {
      draw('M-50 -30Q-66 -90 0 -162Q66 -90 50 -30Q0 -48 -50 -30Z', s.cloth); draw('M0 -140V-60M-24 -104H24', null, 16); c.strokeStyle = GOLD; c.lineWidth = 8; c.stroke(path('M0 -138V-62M-22 -104H22'));
      oval(0, 0, 56, 56, SKIN); draw('M-54 -34Q0 -56 54 -34L56 -14Q0 -36 -56 -14Z', sash, 6); oval(-50, 6, 11, 14, SKIN, 5); eyes(o.face, 18, 2, 21, .9);
      for (const x of [-12, 48]) { c.fillStyle = 'rgba(224,80,70,.3)'; c.beginPath(); c.arc(x, 24, 10, 0, TAU); c.fill(); }
      if (o.face === 'shock') oval(20, 34, 10, 13, '#7c1b1b', 4); else if (o.face === 'happy') draw('M4 28Q20 48 36 28Z', '#7c1b1b', 5); else { c.beginPath(); c.moveTo(10, 34); c.quadraticCurveTo(20, 39, 30, 34); pen(null, 5); } oval(28, 14, 10, 8, '#f2b184', 5);
    });
    if (o.staff !== undefined && o.front) crook(...o.front[1], o.staff); if (o.front) { tube([[42, -218], o.front[0], o.front[1]], 34, s.cloth); oval(...o.front[1], 21, 21, SKIN); }
  });
}
const crook = (x, y, rot) => at(x, y, rot, () => { for (const [w, f] of [[30, INK], [16, GOLD]]) { c.strokeStyle = f; c.lineWidth = w; c.lineCap = 'round'; c.stroke(path('M0 160V-190Q0 -262 58 -262Q112 -262 110 -212Q106 -170 70 -178')); } });
function rook(o) {
  const stone = o.side === 'w' ? '#eee6d6' : '#5a5c6b', dim = o.side === 'w' ? '#cfc4ad' : '#42444f', s = SUIT[o.side], bob = Math.abs(Math.sin(o.phase || 0)) * (o.swing || 0) * 12; legs(o.phase || 0, o.swing || 0, 44, 40, 34, dim, s.boot);
  at(0, -bob, o.lean || 0, () => {
    if (o.back) { tube([[-88, -170], o.back[0], o.back[1]], 36, dim); oval(...o.back[1], 24, 24, SKIN); }
    draw('M-92 -300L-104 -46Q0 -24 104 -46L92 -300Z', stone); draw('M-120 -372H-74V-344H-26V-372H26V-344H74V-372H120V-292H-120Z', stone); draw('M-120 -306H120V-288H-120Z', dim, 6);
    for (const [x, y] of [[-78, -262], [52, -92], [-66, -110], [-22, -72], [66, -262]]) { c.fillStyle = dim; c.fillRect(x - 18, y - 9, 36, 17); }
    draw('M-70 -418V-376M-70 -418L-14 -402L-70 -386', o.side === 'w' ? '#3f7ad6' : '#d9422b', 6);
    at(12, -210, o.nod || 0, () => { eyes(o.soot && o.face !== 'shut' ? 'shock' : o.face, 10, -20, 34, 1.15); if (o.mouth) { oval(14, 34, 40 * o.mouth, 36 * o.mouth, '#2a2730', 7); if (o.mouth > .6) at(14, 34, 0, () => { const L = 90 * (o.mouth - .5) * 2 * (1 - (o.recoil || 0) * .5); draw(`M0 -26H${L}V26H0Z`, '#555866'); oval(L, 0, 13, 32, '#3a3c48'); oval(L + 1, 0, 7, 20, INK, 0); }); } else if (o.face === 'happy') draw('M-20 22Q14 62 48 22Z', '#7c1b1b', 6); else if (o.face === 'shock') oval(14, 36, 16, 20, '#7c1b1b', 5); else { c.beginPath(); c.moveTo(-8, 34); c.lineTo(36, 34); pen(null, 7); } });
    if (o.soot) { c.fillStyle = 'rgba(30,28,34,.5)'; for (const [x, y, r] of [[-40, -230, 30], [58, -240, 26], [30, -150, 34], [-30, -160, 24]]) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); } }
    if (o.front) { tube([[90, -170], o.front[0], o.front[1]], 36, dim); oval(...o.front[1], 24, 24, SKIN); }
  });
}
// Any piece as a character that looks right, in one of a few moods.
const TALL = { p: 310, n: 470, b: 470, r: 420, q: 450, k: 490 }, ARM = { p: [34, -146, 1], b: [42, -218, 1.15], r: [92, -170, 1], q: [34, -244, 1], k: [54, -226, 1.15], n: [0, 0, 0] };
function who(type, side, mood, u, o = {}) {
  const [sx, sy, k] = ARM[type], w = Math.sin(u * 30) * 20, up = mood === 'shock' || mood === 'dizzy', arm = h => up ? [[h * (sx + 58 * k), sy - 20], [h * (sx + 62 * k), sy - 112 * k + h * w]] : [[h * (sx + 34 * k), sy + 46 * k], [h * (sx + 26 * k), sy + 92 * k]];
  const q = { side, face: mood, phase: u * 10, front: arm(1), back: arm(-1), t: u, ...o };
  if (type === 'n') at(0, 0, 0, () => horse({ ...q, face: { angry: 'calm', happy: 'calm' }[mood] || mood }), -.85, .85); else ({ p: pawn, b: bishop, r: rook, q: queen, k: king })[type](q);
}
const mallet = (x, y, rot, k = 1) => at(x, y, rot, () => { draw('M-13 30H13V-250H-13Z', '#b98246'); draw('M-120 -350H120V-230H-120Z', '#8c5a34'); draw('M-120 -350H-84V-230H-120Z M84 -350H120V-230H84Z', GOLD); }, k, k);
const star = (x, y, r, fill, n = 11, spin = 0) => at(x, y, spin, () => { c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n, q = i % 2 ? r * .56 : r; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); pen(fill, 8); });
const twinkle = (x, y, k) => { if (k > 0 && k < 1) star(x, y, Math.sin(Math.PI * k) * 80, '#fff', 4, k * 2); };
// Sent flying: spins away and gets smaller, up to a point in the sky.
const fly = (x, y, to, f, fn) => { if (f < 1) at(mix(x, to[0], f), mix(y - 160, to[1], ease(f)), f * 14, () => { c.translate(0, 160); fn(); }, mix(1, .05, ease(f)), mix(1, .05, ease(f))); };
const bang = (text, x, y, u, a, b, fill = '#ffd84a') => { if (u <= a || u >= b) return; const k = spring(seg(u, a, a + .2)) * (1 - seg(u, b - .2, b)); at(x, y, 0, () => { star(0, 0, 200, fill); word(text, 0, 36, 110, 1, '#fff'); }, k, k); };
// Draws something in two halves along a leaning line; `d` tells how far the left half has slid. The cut is clean white, like bread.
let half;
function halves(fn, x, y, d, keepRight, tip) {
  half ??= Object.assign(document.createElement('canvas'), { width: 700, height: 760 }); const h = half.getContext('2d'), old = c;
  h.clearRect(0, 0, 700, 760); c = h; c.save(); c.translate(350, 680); fn(); c.restore(); c = old;
  for (const side of [1, -1]) { c.save(); if (side < 0) { c.translate(x - d * 95, y + 0); c.translate(-60, 0); c.rotate(-d * 1.42); c.translate(60, 0); } else { c.translate(x + 70, y); c.rotate(-tip); c.translate(-70, 0); }
    c.beginPath(); c.moveTo(-6, -700); c.lineTo(34, 200); c.lineTo(side < 0 ? -500 : 500, 200); c.lineTo(side < 0 ? -500 : 500, -700); c.closePath(); c.clip(); c.drawImage(half, -350, -680);
    if (d > 0) { c.globalCompositeOperation = 'source-over'; c.beginPath(); const e = side < 0 ? -9 : 9; c.moveTo(10 + e, -262); c.lineTo(27 + e, -114); c.strokeStyle = INK; c.lineWidth = 30; c.lineCap = 'butt'; c.stroke(); c.strokeStyle = '#ffe9c9'; c.lineWidth = 16; c.stroke(); } c.restore(); }
}

// ---- places ----
// The same scene can happen in five places: 0 is the scene's own meadow.
let spot = 0; export const SPOTS = 5;
const far = (i, go, k, n = 1700) => ((i * n / 5 - go * k) % n + n) % n - 300;
function meadow(sky, hill, grass, t, go = 0) {
  if (spot) return [null, night, snow, beach, hall][spot](t, go);
  c.fillStyle = sky; c.fillRect(-80, -80, S + 160, S + 160); oval(890, 170, 66, 66, '#ffe08a', 7);
  for (let i = 0; i < 4; i++) { const x = ((i * 400 + t * 14 - go * .05) % 1600 + 1600) % 1600 - 200, y = 130 + noise(i + 2) * 170; draw(`M${x} ${y}q-52 0 -46 -38q8 -36 48 -26q18 -46 66 -28q28 12 30 34q50 -6 48 30q-4 28 -40 28z`, '#fff', 6); }
  for (let i = -1; i < 5; i++) { const x = ((i * 420 - go * .2) % 2520 + 2520) % 2520 - 620; draw(`M${x - 60} 800Q${x + 220} ${470 + noise(i + 9) * 90} ${x + 520} 800Z`, hill, 7); }
  { const x = ((640 - go * .3) % 2200 + 2200) % 2200 - 500; draw(`M${x} 770V560h34v24h30v-24h34v24h30v-24h34V770Z M${x + 162} 770V640h110V770Z`, '#e9dcc3', 7); draw(`M${x + 80} 560V490l64 22l-64 22`, '#d9422b', 6); draw(`M${x + 62} 770V704q19 -26 38 0V770Z`, INK, 0); }
  c.beginPath(); c.moveTo(-80, 776); c.quadraticCurveTo(540, 752, 1160, 776); c.lineTo(1160, 1160); c.lineTo(-80, 1160); c.closePath(); pen(grass, 7);
  for (let i = 0; i < 16; i++) { const x = ((noise(i) * 1500 - go) % 1500 + 1500) % 1500 - 200, y = 815 + noise(i + 30) * 230; c.beginPath(); c.moveTo(x - 12, y - 14); c.lineTo(x - 4, y); c.lineTo(x + 2, y - 20); c.lineTo(x + 6, y); c.lineTo(x + 15, y - 12); c.strokeStyle = 'rgba(20,60,30,.45)'; c.lineWidth = 6; c.stroke(); }
}
const floor = fill => { c.beginPath(); c.moveTo(-80, 776); c.quadraticCurveTo(540, 752, 1160, 776); c.lineTo(1160, 1160); c.lineTo(-80, 1160); c.closePath(); pen(fill, 7); };
const back = fill => { c.fillStyle = fill; c.fillRect(-80, -80, S + 160, S + 160); };
function night(t, go) {
  back('#39427f'); for (let i = 0; i < 26; i++) { const k = 3 + noise(i) * 4 + Math.sin(t * 3 + i) * 1.5; c.fillStyle = '#ffe9a8'; c.beginPath(); c.arc(noise(i + 40) * 1080, noise(i + 70) * 520, k, 0, TAU); c.fill(); }
  oval(880, 180, 74, 74, '#ffe9a8', 7); oval(904, 160, 14, 14, '#efcf80', 0); oval(858, 204, 20, 20, '#efcf80', 0);
  for (let i = 0; i < 5; i++) { const x = far(i, go, .2, 2100); draw(`M${x - 60} 800Q${x + 220} ${500 + noise(i + 9) * 90} ${x + 520} 800Z`, '#4f5aa3', 7); }
  for (let i = 0; i < 5; i++) { const x = far(i, go, .35); draw(`M${x} 780V690h34v90z`, '#6b4a3a', 6); draw(`M${x - 70} 706L${x + 17} 470L${x + 104} 706Z`, '#2f6b62', 7); }
  floor('#4b8a6a');
}
function snow(t, go) {
  back('#bfe0f5'); for (let i = 0; i < 5; i++) { const x = far(i, go, .15, 2100), h = 380 + noise(i + 3) * 120; draw(`M${x - 160} 800L${x + 120} ${h}L${x + 400} 800Z`, '#8fb2d6', 7); draw(`M${x + 120} ${h}L${x + 50} ${h + 112}L${x + 96} ${h + 92}L${x + 122} ${h + 126}L${x + 150} ${h + 92}L${x + 190} ${h + 112}Z`, '#fff', 6); }
  { const x = far(2, go, .35) + 60; oval(x, 720, 72, 66, '#fff', 7); oval(x, 620, 48, 46, '#fff', 7); oval(x - 14, 612, 5, 6, INK, 0); oval(x + 16, 612, 5, 6, INK, 0); draw(`M${x} 622L${x + 52} 630L${x} 640Z`, '#f2913c', 5); draw(`M${x - 44} 584H${x + 44}M${x - 28} 582V530H${x + 28}V582`, INK, 9); }
  floor('#f4f8fc'); for (let i = 0; i < 26; i++) { const q = (t * .16 + noise(i)) % 1; c.fillStyle = '#fff'; c.beginPath(); c.arc(noise(i + 20) * 1140 - 30 + Math.sin(t * 2 + i) * 18, q * 1120 - 20, 6 + noise(i + 5) * 6, 0, TAU); c.fill(); }
}
function beach(t, go) {
  back('#8fdcf0'); oval(200, 170, 70, 70, '#ffe08a', 7); c.beginPath(); c.rect(-80, 610, 1240, 220); pen('#3f9fd0', 7);
  for (let i = 0; i < 9; i++) { const x = (noise(i) * 1240 + t * 26) % 1240 - 80, y = 640 + noise(i + 4) * 90; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 22, y - 14, x + 44, y); c.strokeStyle = '#fff'; c.lineWidth = 7; c.stroke(); }
  { const x = 760 + Math.sin(t * .8) * 16; at(x, 640, Math.sin(t * 2) * .05, () => { draw('M-80 -20H80L52 22H-52Z', '#d9422b', 6); draw('M0 -20V-170L78 -44H0', '#fff', 6); }); }
  { const x = far(0, go, .35) + 330; draw(`M${x} 800Q${x + 30} 600 ${x - 20} 440L${x + 18} 436Q${x + 74} 600 ${x + 50} 800Z`, '#b98246', 7); for (const [a, k] of [[-2.7, 1], [-2.1, .8], [-.4, 1], [-1.1, .8], [.25, .8], [2.9, .8]]) at(x, 440, a + Math.sin(t * 1.6 + a) * .04, () => draw('M0 0Q90 -60 190 10Q90 -6 0 0Z', '#3f9f5a', 6), k, k); }
  floor('#f3d897');
}
function hall(t, go) {
  back('#d9b98f'); for (let r = 0; r < 9; r++) for (let i = -1; i < 9; i++) { c.strokeStyle = 'rgba(120,80,50,.28)'; c.lineWidth = 5; c.strokeRect(((i * 150 + (r % 2) * 75 - go * .2) % 1350 + 1350) % 1350 - 150, r * 88, 150, 88); }
  for (let i = 0; i < 5; i++) { const x = far(i, go, .2, 1750); draw(`M${x} 560V330Q${x + 60} 240 ${x + 120} 330V560Z`, '#8fd0f2', 8); draw(`M${x + 60} 290V560M${x} 430H${x + 120}`, null, 7); const y = x + 200; draw(`M${y} 180H${y + 110}V430L${y + 55} 390L${y} 430Z`, i % 2 ? '#d9422b' : '#3f7ad6', 7); draw(`M${y + 28} 310V262l14 14l13 -20l13 20l14 -14V310Z`, GOLD, 5); }
  floor('#efe2cb'); c.save(); c.clip(); c.fillStyle = '#c98f64'; for (let r = 0; r < 4; r++) for (let i = -8; i < 9; i++) if ((i + r) % 2 === 0) { const y0 = 760 + r * r * 22 + r * 40, y1 = 760 + (r + 1) ** 2 * 22 + (r + 1) * 40, k0 = 1 + r * .3, k1 = 1.3 + r * .3, off = 540 - (go % 260) * .9; c.beginPath(); c.moveTo(off + i * 130 * k0, y0); c.lineTo(off + (i + 1) * 130 * k0, y0); c.lineTo(off + (i + 1) * 130 * k1, y1); c.lineTo(off + i * 130 * k1, y1); c.fill(); } c.restore();
  c.beginPath(); c.moveTo(-80, 776); c.quadraticCurveTo(540, 752, 1160, 776); pen(null, 7);
}
const dust = (x, d, n = 9, big = 1) => { for (let i = 0; i < n; i++) { const a = Math.PI + i / (n - 1) * Math.PI, r = (1 - Math.exp(-d * 5)) * (120 + noise(i) * 90) * big, q = 34 * (1 - seg(d, .1, .7)) * (.6 + noise(i + 3) * .6); if (q > 5) oval(x + Math.cos(a) * r, G + Math.sin(a) * r * .35, q, q, '#fff', 5); } };
const starlets = (x, y, t, k = 1) => { for (let i = 0; i < 4; i++) { const a = t * 5 + i * TAU / 4; at(x + Math.cos(a) * 74 * k, y + Math.sin(a) * 20 * k, t * 4, () => draw('M0 -17L5 -5L17 -4L8 4L11 17L0 10L-11 17L-8 4L-17 -4L-5 -5Z', '#ffd84a', 4)); } };
const word = (str, x, y, size, k, fill, rot = -.08) => { if (k <= .01) return; at(x, y, rot, () => { c.font = `600 ${size}px Plex`; c.textAlign = 'center'; c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = size * .24; c.strokeText(str, 0, 0); c.fillStyle = fill; c.fillText(str, 0, 0); }, k, k); };
const flash = (x, y, rot, k) => { if (k <= 0 || k >= 1) return; at(x, y, rot, () => { c.beginPath(); const L = 620, w = 60 * (1 - k); c.moveTo(-L, 0); c.quadraticCurveTo(0, -w, L, 0); c.quadraticCurveTo(0, w, -L, 0); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = INK; c.lineWidth = 5 * (1 - k); c.stroke(); }); };

// One character on the ground; `y` lifts it, `dir` -1 looks left.
const put = (type, side, x, mood, u, o = {}, dir = 1, y = 0, rot = 0, sx = 1, sy = 1) => { if (y < 700) shadow(x, 110 * Math.max(.3, 1 - y / 700)); at(x, G + 14 - y, rot, () => who(type, side, mood, u, o), dir * sx, sy); };
// An arm that reaches a point, measured from the feet of its owner.
const reach = (type, x, y) => { const [sx, sy] = ARM[type]; return [[(sx + x) / 2, (sy + y) / 2 + 22], [x, y]]; };
const quake = (u, t, k = 16) => { const q = u > t ? (1 - seg(u, t, t + .32)) * k : 0; c.translate(Math.sin(u * 85) * q, Math.cos(u * 70) * q); };
const heart = (x, y, k, rot = 0, fill = '#e8425a') => at(x, y, rot, () => draw('M0 26Q-44 -4 -26 -28Q-8 -40 0 -16Q8 -40 26 -28Q44 -4 0 26Z', fill, 6), k, k);
const puff = (x, y, d, k = 1) => { if (d <= 0 || d > .8) return; for (let i = 0; i < 11; i++) { const a = i * TAU / 11, r = (1 - Math.exp(-d * 7)) * 170 * k, q = 78 * k * (1 - seg(d, .15, .8)); if (q > 4) oval(x + Math.cos(a) * r, y + Math.sin(a) * r, q, q, i % 3 ? '#fff' : '#ece6f5', 6); } };
// Falls over backwards, stiff as a board.
const timber = (type, side, x, u, a, b, o = {}) => { const k = seg(u, a, b) ** 2; if (k >= 1) dust(x + 60, u - b, 9, .8); put(type, side, x - k * 130, 'dizzy', u, { swing: 0, ...o }, -1, k * 30, k * 1.5); if (k >= 1) starlets(x - 150 + TALL[type], G - 170, u, 1.1); };
const joy = (u, a) => u > a ? { nod: Math.sin((u - a) * 11) * .07 } : {};

export const SCENES = {
  // ---- short ones, for any piece ----
  gift: { length: 3.0, cues: [[.05, 'steps', .55], [.6, 'huh'], [.95, 'boing'], [1.05, 'boot'], [1.15, 'fall'], [2.2, 'ting']], draw(me, foe, u, A, V) {
    const hit = 1.05, f = seg(u, hit, 2.2), x = mix(1200, 800, seg(u, 0, .6)), out = ease(seg(u, .93, hit)) * (1 - .35 * io(seg(u, 1.6, 2.2))); quake(u, hit); meadow('#ffe2a8', '#e8b867', '#79b45a', u);
    put(A, me, 220, u > .9 ? 'happy' : 'calm', u, joy(u, 1.1)); if (f <= 0) put(V, foe, x, u > .93 ? 'shock' : 'calm', u, { swing: u < .6 ? .7 : 0, phase: u * 12, nod: u > .6 && u < .93 ? .14 : 0 }, -1); else fly(x, G, [930, 150], f, () => who(V, foe, 'dizzy', u)); twinkle(930, 150, seg(u, 2.2, 2.7));
    if (out > 0) { const X = 540 + out * 250, y = G - 210; c.beginPath(); c.moveTo(500, G - 110); for (let i = 1; i <= 12; i++) c.lineTo(mix(500, X, i / 12), mix(G - 110, y, i / 12) + (i % 2 ? 30 : -30)); c.strokeStyle = INK; c.lineWidth = 20; c.stroke(); c.strokeStyle = '#c9ced6'; c.lineWidth = 9; c.stroke(); draw(`M${X - 30} ${y - 40}H${X + 6}V${y + 40}H${X - 30}Z`, '#fff'); oval(X + 60, y, 72, 62, '#d9422b'); oval(X + 34, y - 44, 36, 24, '#d9422b', 7, -.4); }
    draw(`M400 ${G + 10}V${G - 130}H580V${G + 10}Z`, '#3f7ad6'); draw(`M472 ${G + 10}V${G - 130}H508V${G + 10}Z`, GOLD, 6); at(400, G - 130, -2.1 * ease(seg(u, .9, 1.05)), () => { draw('M-14 -44H194V0H-14Z', '#3f7ad6'); draw('M72 -44H108V0H72Z', GOLD, 6); draw('M90 -44Q30 -110 24 -66Q30 -44 90 -44Q150 -110 156 -66Q150 -44 90 -44Z', GOLD, 6); });
    bang('Boing!', 640, 300, u, hit, 2.1); if (u > .5 && u < .95) word('For me?', x - 20, G - TALL[V] - 40, 96, spring(seg(u, .5, .7)), '#fff');
  } },

  banana: { length: 2.9, cues: [[.05, 'whistle2'], [.95, 'leap'], [1.65, 'thud'], [2.0, 'huh']], draw(me, foe, u, A, V) {
    const slip = .95, land = 1.65, x = mix(1230, 690, seg(u, 0, slip)), k = seg(u, slip, land), up = Math.sin(Math.PI * k) * 240, px = u < .4 ? mix(330, 640, u / .4) : u < slip ? 640 : mix(640, 380, ease(seg(u, slip, 1.3))), py = u < .4 ? Math.sin(Math.PI * u / .4) * 260 : u < slip ? 0 : Math.sin(Math.PI * seg(u, slip, 1.3)) * 150; quake(u, land, 14); meadow('#bfeccf', '#7fcf9c', '#5fae5c', u);
    put(A, me, 200, u > 1.0 ? 'happy' : 'calm', u, u < .4 ? { front: reach(A, 130, -260) } : joy(u, 1.7));
    at(px, G + 6 - py, u < .4 || k ? u * 9 : 0, () => { for (const [q, r] of [[-1, .5], [1, -.5], [0, 0]]) at(0, -30, r, () => draw(q ? `M0 0Q${q * 60} 0 ${q * 74} 40Q${q * 40} 30 0 16Z` : 'M-12 0Q-16 30 0 44Q16 30 12 0Z', '#ffd84a', 6)); draw('M-10 -56H10L14 -26H-14Z', '#b98246', 5); }, 1.15, 1.15);
    if (k < 1) put(V, foe, x - k * 60, k ? 'shock' : 'happy', u, { swing: k ? .9 : .7, phase: u * (k ? 30 : 12) }, -1, up + k * 40, k * (1.52 + TAU)); else { dust(x + 100, u - land); put(V, foe, x - 60, 'dizzy', 0, { swing: 0 }, -1, 40, 1.52); starlets(x + TALL[V] - 80, G - 170, u, 1.2); }
    if (k && k < 1) word('Whoa!', 560, 260, 130, spring(seg(u, slip, slip + .2)), '#fff'); bang('Splat!', 720, 380, u, land, 2.6);
  } },

  balloon: { length: 3.1, cues: [[.1, 'steps', .4], [.5, 'puffs'], [1.2, 'pop'], [1.35, 'leap'], [1.7, 'fall']], draw(me, foe, u, A, V) {
    const blow = ease(seg(u, .45, 1.15)), up = seg(u, 1.25, 2.9) ** 1.6 * 1300, x = 700 + Math.sin(u * 3) * 26 * seg(u, 1.3, 1.8), top = TALL[V]; meadow('#a9d8f7', '#7cb8d8', '#6bb06a', u);
    put(A, me, mix(60, 330, seg(u, 0, .4)), u > 1.3 ? 'happy' : 'calm', u, u < .4 ? { swing: .7, phase: u * 14 } : u < 1.3 ? { front: reach(A, 150, -190) } : { front: reach(A, 130, -330 + Math.sin(u * 14) * 30), ...joy(u, 1.4) });
    const by = G - top - 230 - up, r = 40 + 115 * blow; if (u > .4) { c.beginPath(); c.moveTo(x, G - 150 - up); c.quadraticCurveTo(x + 40, G - top - 40 - up, x, by + r * 1.1); c.strokeStyle = INK; c.lineWidth = 7; c.stroke(); }
    put(V, foe, x, u < .7 ? 'calm' : 'shock', u, { swing: up ? .8 : 0, phase: u * 16, nod: u > .4 && u < .7 ? -.14 : 0 }, -1, up, Math.sin(u * 4) * .06 * (up ? 1 : 0)); if (u > .4) { oval(x, by, r, r * 1.12, '#e8425a', 8); draw(`M${x - 16} ${by + r * 1.12 + 20}L${x} ${by + r * 1.1}L${x + 16} ${by + r * 1.12 + 20}Z`, '#e8425a', 6); oval(x - r * .35, by - r * .4, r * .16, r * .26, '#ffb3bd', 0, .5); }
    if (u > 1.5 && u < 2.9) word('Bye-bye!', 420, 300, 130, spring(seg(u, 1.5, 1.7)), '#fff');
  } },

  pie: { length: 2.8, cues: [[.2, 'leap'], [.75, 'splat'], [1.5, 'creak'], [1.95, 'thud']], draw(me, foe, u, A, V) {
    const hit = .75, k = seg(u, .3, hit), vx = 730, head = { p: 214, n: 330, b: 296, r: 196, q: 322, k: 326 }[V], hy = G + 14 - head; quake(u, hit, 10); meadow('#f7c6d8', '#d98fb0', '#6bb06a', u);
    put(A, me, 250, u > hit ? 'happy' : 'angry', u, u < .3 ? { front: reach(A, 60, -330) } : u < 1 ? { front: reach(A, 160, -250), lean: .1 } : joy(u, 1.2));
    const pie = (x, y, r, z = 1) => at(x, y, r, () => { draw('M-84 6H84L62 44H-62Z', '#d9964a'); draw('M-84 8Q-70 -34 -40 -22Q-20 -62 6 -34Q40 -54 50 -20Q82 -26 84 8Z', '#fff', 6); oval(4, -44, 13, 13, '#d9422b', 5); }, z, z);
    const cream = () => { c.translate(vx, G + 14); const q = seg(u, 1.5, 1.95) ** 2; c.translate(-130 * q, -30 * q); c.rotate(q * 1.5); star(-14, -head, 118, '#fff', 8, .2); for (const h of [-1, 1]) oval(-22 + h * 30, -head - 10, 13, 15 * (Math.sin(u * 9) > .9 ? .2 : 1), INK, 0); oval(-24, -head + 28, 15, 11, '#7c1b1b', 5); };
    if (u < 1.5) put(V, foe, vx, u < .35 ? 'calm' : u < hit ? 'shock' : 'dizzy', u, {}, -1, 0, u > hit ? Math.sin((u - hit) * 20) * .06 * (1 - seg(u, hit, 1.4)) : 0); else timber(V, foe, vx, u, 1.5, 1.95);
    if (u < .3) pie(250 + 70, G - 390, .1); else if (k < 1) pie(mix(320, vx - 60, k), mix(G - 370, hy, k) - Math.sin(Math.PI * k) * 130, k * 1.3); else { c.save(); cream(); c.restore(); }
    bang('Splat!', 560, 280, u, hit, 1.7, '#ff9ec4');
  } },

  weight: { length: 2.8, cues: [[.05, 'whistle2'], [.7, 'fall2'], [1.15, 'cannon2'], [1.2, 'thud']], draw(me, foe, u, A, V) {
    const hit = 1.15, vx = 730, y = u < .55 ? -760 : mix(-900, 0, seg(u, .6, hit) ** 2), flat = u > hit; quake(u, hit, 24); meadow('#ffd0b8', '#e39a7c', '#79b45a', u);
    c.fillStyle = 'rgba(20,20,40,.28)'; c.beginPath(); c.ellipse(vx, G + 12, 190 * seg(u, .2, hit), 30 * seg(u, .2, hit), 0, 0, TAU); c.fill();
    put(A, me, 230, u > hit ? 'happy' : 'calm', u, u < .5 ? { front: reach(A, 110, -330) } : joy(u, 1.4)); if (u < .5) { c.beginPath(); c.moveTo(340, G - 330); c.lineTo(vx, -40); c.strokeStyle = INK; c.lineWidth = 12; c.stroke(); }
    if (!flat) put(V, foe, vx, u < .6 ? 'happy' : u < .8 ? 'calm' : 'shock', u, { nod: u > .5 && u < .8 ? -.2 : 0 }, -1);
    at(vx, G + y, flat ? Math.sin(u * 30) * .02 * (1 - seg(u, hit, hit + .4)) : 0, () => { oval(0, -330, 44, 44, null, 26); draw('M-140 -300H140L190 0H-190Z', '#555866', 10); c.font = '600 120px Plex'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.fillText('10 t', 0, -90); });
    if (flat) { dust(vx, u - hit, 13, 1.8); for (const h of [-1, 1]) { const q = spring(seg(u, 1.5, 1.7)); if (q > .02) at(vx + h * 196, G - 2, h * (.3 + Math.sin(u * 12) * .1), () => { tube([[0, 0], [h * 40 * q, -40 * q]], 26, SUIT[foe].cloth); oval(h * 44 * q, -46 * q, 20, 20, SKIN); }); } if (u > 1.6) starlets(vx, G - 400, u, 1.3); }
    bang('Crash!', 420, 270, u, hit, 2.2);
  } },

  rug: { length: 2.7, cues: [[.1, 'steps', .4], [.75, 'draw'], [.9, 'leap'], [1.55, 'thud'], [1.9, 'huh']], draw(me, foe, u, A, V) {
    const pull = .85, land = 1.55, k = seg(u, pull, land), vx = 740, slide = ease(seg(u, pull, 1.15)) * 620; quake(u, land, 14); meadow('#d7c9f2', '#a893d8', '#5fae5c', u);
    const L = 360 - slide, wave = seg(u, .55, pull) * (1 - k) * 18; draw(`M${L} ${G - 6}Q${L + 160} ${G - 6 - wave * 2} ${L + 300} ${G - 6}T${L + 600} ${G - 6}V${G + 34}H${L}Z`, '#d9422b'); draw(`M${L + 14} ${G + 22}H${L + 590}`, null, 0); c.strokeStyle = GOLD; c.lineWidth = 8; c.stroke(path(`M${L + 14} ${G + 20}H${L + 588}`));
    put(A, me, 200 - ease(seg(u, pull, 1.1)) * 40, u < pull ? 'calm' : u < 1.2 ? 'angry' : 'happy', u, u < 1.2 ? { front: reach(A, 150, -40 - 90 * seg(u, .5, pull)), lean: -.14 * seg(u, .6, pull) } : joy(u, 1.6)); if (u < 1.15) { const h = 200 + 150; c.beginPath(); c.moveTo(h - ease(seg(u, pull, 1.1)) * 40, G - 26 - 90 * seg(u, .5, pull)); c.lineTo(Math.max(L, -100) + 8, G); c.strokeStyle = INK; c.lineWidth = 14; c.stroke(); }
    if (k < 1) put(V, foe, vx - k * 180, k ? 'shock' : u < .5 ? 'happy' : 'calm', u, { swing: k ? .8 : 0, phase: u * 26 }, -1, Math.sin(Math.PI * k) * 330 + k * 40, k * (1.52 - TAU)); else { dust(vx, u - land); put(V, foe, vx - 180, 'dizzy', 0, { swing: 0 }, -1, 40, 1.52); starlets(vx - 200 + TALL[V], G - 170, u, 1.2); }
    if (k && k < 1) word('Whoops!', 720, 240, 130, spring(seg(u, pull, pull + .2)), '#fff');
  } },

  seesaw: { length: 2.9, cues: [[.1, 'steps', .45], [.55, 'leap'], [1.05, 'bonk'], [1.1, 'fall'], [2.2, 'ting']], draw(me, foe, u, A, V) {
    const hit = 1.05, tilt = mix(.17, -.17, spring(seg(u, hit, hit + .3))), f = seg(u, hit, 2.2), end = (h, r) => [580 + Math.cos(tilt) * r * h, G - 86 + Math.sin(tilt) * r * h]; quake(u, hit, 14); meadow('#a8dcc8', '#6fb58c', '#5fae5c', u);
    const [lx, ly] = end(-1, 250), [rx, ry] = end(1, 250), j = seg(u, .5, hit); draw(`M580 ${G - 90}L650 ${G + 12}H510Z`, '#d9422b');
    at(580, G - 86, tilt, () => draw('M-330 -14H330V16H-330Z', '#d9a05a'));
    if (f <= 0) put(V, foe, rx, u < .5 ? 'happy' : u < .75 ? 'calm' : 'shock', u, {}, -1, G - ry + 26); else fly(rx, ry, [880, 130], f, () => who(V, foe, 'dizzy', u)); twinkle(880, 130, seg(u, 2.2, 2.7));
    if (u < hit) put(A, me, mix(-150, 120, seg(u, 0, .5)) + (lx - 120) * j, u < .5 ? 'calm' : 'angry', u, { swing: u < .5 ? .7 : 0, phase: u * 14 }, 1, j ? Math.sin(Math.PI * j * .82) * 420 + (G - ly + 12) * j * .5 : 0); else put(A, me, lx, 'happy', u, joy(u, 1.4), 1, G - ly + 26);
    bang('Wheee!', 620, 280, u, hit, 2.1);
  } },

  // ---- short ones that belong to a piece ----
  frog: { length: 3.0, cues: [[.15, 'draw'], [.55, 'magic'], [.95, 'poof'], [1.7, 'ribbit'], [2.1, 'leap'], [2.5, 'leap']], draw(me, foe, u, A, V) {
    const hit = .95, vx = 740, zap = seg(u, .5, hit), hop = u > 1.9 ? (u - 1.9) / .45 : 0, fx = vx + hop * 150, fy = Math.abs(Math.sin(Math.PI * hop)) * 150; meadow('#cdb8f0', '#9b83d0', '#5fae5c', u);
    const hand = [150, -300 + Math.sin(u * 20) * 16 * (zap && zap < 1 ? 1 : 0)]; put(A, me, 260, u < hit ? 'angry' : 'happy', u, u < 1.5 ? { front: reach(A, ...hand) } : joy(u, 1.5));
    if (u < 1.5) at(260 + hand[0], G + 14 + hand[1], .9, () => { draw('M-7 40V-120H7V40Z', INK, 6); draw('M-7 -98H7V-122H-7Z', '#fff', 5); at(0, -138, u * 3, () => star(0, 0, 40, '#ffd84a', 5)); });
    if (zap && u < hit + .15) for (let i = 0; i < 9; i++) { const q = clamp(zap * 1.5 - i * .055); at(mix(530, vx, q), mix(G - 370, G - 220, q) + Math.sin(q * 9 + i) * 44, u * 8 + i, () => star(0, 0, 16 + i % 3 * 10, ['#ffd84a', '#ff8fc0', '#7cc4ff'][i % 3], 5)); }
    if (u < hit) put(V, foe, vx, u < .5 ? 'calm' : 'shock', u, {}, -1); else { shadow(fx, 70); at(fx, G + 14 - fy, 0, () => { const q = u > 1.7 && u < 2 ? 1.12 : 1; draw('M-96 -10Q-120 -60 -70 -62M96 -10Q120 -60 70 -62', '#4f9f45', 8); oval(0, -58, 96, 62, '#6cc05a'); oval(0, -38, 62, 36 * q, '#d8f0a8', 5); for (const h of [-1, 1]) { oval(h * 46, -122, 32, 32, '#6cc05a'); oval(h * 46, -124, 18, 20, '#fff', 4); oval(h * 46 + 5, -122, 8, 10, INK, 0); draw(`M${h * 40} -4Q${h * 90} -16 ${h * 104} 4H${h * 36}Z`, '#4f9f45', 6); } c.beginPath(); c.moveTo(-40, -76); c.quadraticCurveTo(0, -46, 40, -76); pen(null, 7); if (V === 'q') crown(0, -146, .5); if (V === 'b') at(0, -140, 0, () => draw('M-30 0Q-36 -40 0 -74Q36 -40 30 0Z', SUIT[foe].cloth, 6)); if (V === 'p') at(0, -140, 0, () => draw('M-36 0Q-36 -46 0 -48Q36 -46 36 0Z', foe === 'w' ? '#cfd8e3' : '#5d6272', 6)); }); }
    puff(vx, G - 190, u - hit); bang('Poof!', vx - 30, 300, u, hit, 1.6, '#c79bff'); if (u > 1.65 && u < 2.7) word('Ribbit!', fx - 40, G - 260 - fy * .4, 120, spring(seg(u, 1.65, 1.85)), '#baf08a');
  } },

  kiss: { length: 3.0, cues: [[.35, 'kiss'], [1.0, 'ting'], [1.3, 'sigh'], [2.2, 'thud']], draw(me, foe, u, A, V) {
    const hit = 1.0, vx = 740, hand = u < .35 ? [44, -300] : [150, -290]; meadow('#ffd3df', '#f2a3b9', '#79b45a', u);
    put('q', me, 270, u < .35 ? 'shut' : 'happy', u, u < 1.3 ? { front: reach('q', ...hand), lean: u > .3 ? .06 : 0 } : joy(u, 1.5));
    const k = seg(u, .4, hit); if (k > 0 && k < 1) heart(mix(450, vx - 30, k), G - 320 + Math.sin(k * 9) * 40, 1.5 + k * .6, Math.sin(k * 12) * .2);
    if (u < 1.75) put(V, foe, vx, u < .5 ? 'angry' : u < hit ? 'calm' : V === 'n' ? 'shut' : 'happy', u, u > hit ? { nod: Math.sin(u * 8) * .12 } : {}, -1, u > hit ? Math.abs(Math.sin((u - hit) * 12)) * 26 : 0); else timber(V, foe, vx, u, 1.75, 2.2);
    if (u > hit) for (let i = 0; i < 7; i++) { const q = ((u - hit) * .9 + i / 7) % 1; heart(vx + Math.sin(i * 2.4 + q * 3) * 150, G - TALL[V] - 20 - q * 250, .8 * Math.sin(Math.PI * q), Math.sin(i + u * 3) * .3, i % 2 ? '#ff8fb0' : '#e8425a'); }
    if (u > .35 && u < 1.1) word('Mwah!', 330, 250, 130, spring(seg(u, .35, .55)), '#ff8fb0'); if (u > 1.2 && u < 2.1) word('Aww…', 600, 300, 120, spring(seg(u, 1.2, 1.4)), '#fff');
  } },

  twister: { length: 2.8, cues: [[.1, 'wind2'], [.95, 'whirl'], [1.1, 'fall'], [2.2, 'ting']], draw(me, foe, u, A, V) {
    const hit = 1.0, x = u < 1.5 ? mix(180, 740, io(seg(u, .3, hit))) + (u > hit ? Math.sin((u - hit) * 9) * 20 : 0) : mix(740, 420, io(seg(u, 1.5, 2.0))), spin = seg(u, .1, .4) * (1 - seg(u, 1.8, 2.1)), f = seg(u, 1.45, 2.3), t = Math.cos(u * 34 * spin); quake(u, hit, 8); meadow('#c7d6f5', '#93a9dc', '#6bb06a', u);
    const ring = side => { for (let i = 0; i < 7; i++) { const y = G - 20 - i * 74, r = (90 + i * 30) * spin; if (r < 8) continue; c.beginPath(); c.ellipse(x + Math.sin(u * 12 + i) * 14, y, r, r * .24, 0, side ? 0 : Math.PI, side ? Math.PI : TAU); c.strokeStyle = INK; c.lineWidth = 30; c.stroke(); c.strokeStyle = i % 2 ? '#fff' : '#d7e6fb'; c.lineWidth = 17; c.stroke(); } };
    ring(0); put('q', me, x, u > 2.0 ? 'happy' : spin ? 'shut' : 'angry', u, { ...(u > 2.0 ? joy(u, 2) : { front: reach('q', 120, -290), back: reach('q', -120, -290) }) }, Math.abs(t) < .15 ? .15 : t);
    if (u < hit) put(V, foe, 760, u < .4 ? 'calm' : 'shock', u, { lean: u > .7 ? .1 : 0 }, -1); else if (f <= 0) { const a = (u - hit) * 17; at(x + Math.cos(a) * 190, G - 330 + Math.sin(a) * 40 - (u - hit) * 160, a * .6, () => { c.translate(0, 150); who(V, foe, 'shock', u); }, .8, .8); } else fly(x, G - 200, [900, 130], f, () => who(V, foe, 'dizzy', u)); if (spin) ring(1);
    twinkle(900, 130, seg(u, 2.3, 2.75)); if (u > hit && u < 1.9) word('Whoosh!', 460, 240, 130, spring(seg(u, hit, hit + .2)), '#fff');
  } },

  stamp: { length: 2.8, cues: [[.3, 'draw'], [.75, 'fall2'], [1.05, 'cannon2'], [1.7, 'pop'], [2.0, 'huh']], draw(me, foe, u, A, V) {
    const hit = 1.05, vx = 720, y = u < 1.6 ? mix(-980, 0, seg(u, .7, hit) ** 2) : -980 * io(seg(u, 1.6, 2.0)); quake(u, hit, 24); meadow('#ffe2a8', '#e8b867', '#79b45a', u);
    put('k', me, 220, u < hit ? 'angry' : 'happy', u, u < .7 ? { front: reach('k', 130, -400) } : u < 1.6 ? { front: reach('k', 170, -150), lean: .06 } : { ...joy(u, 1.7), stache: Math.sin(u * 14) * .2 });
    if (u < hit) put(V, foe, vx, u < .4 ? 'calm' : 'shock', u, {}, -1); else { shadow(vx, 220); at(vx, G + 10, 0, () => { who(V, foe, 'dizzy', 0, { swing: 0 }); }, -1.55, .13); if (u > 1.75) at(vx, G + 96, 0, () => { const q = spring(seg(u, 1.75, 1.95)); c.scale(q || .01, q || .01); c.beginPath(); c.rect(-190, -56, 380, 112); c.fillStyle = '#fffdf8'; c.fill(); c.strokeStyle = '#c22f2f'; c.lineWidth = 14; c.stroke(); c.font = '600 96px Plex'; c.textAlign = 'center'; c.fillStyle = '#c22f2f'; c.fillText('TAKEN', 0, 34); }); if (u > 1.9) starlets(vx, G - 70, u, 1.4); }
    if (y > -970) at(vx, G + y, 0, () => { draw('M-50 -150Q-30 -300 -70 -380Q-60 -470 0 -470Q60 -470 70 -380Q30 -300 50 -150Z', '#c98046', 9); draw('M-200 -160H200V-30H-200Z', '#8c5a34', 9); draw('M-210 -34H210V4H-210Z', '#c22f2f', 8); }); if (u > hit) dust(vx, u - hit, 13, 1.7);
    bang('Slam!', 440, 250, u, hit, 1.9);
  } },

  bell: { length: 3.0, cues: [[.3, 'fall2'], [.65, 'thud'], [1.1, 'dong'], [1.6, 'dong'], [2.1, 'waddle', .8]], draw(me, foe, u, A, V) {
    const drop = .65, hits = [1.1, 1.6], last = hits.findLast(h => u >= h), ring = last ? Math.exp(-(u - last) * 3.5) : 0, off = seg(u, 2.05, 2.95) * 560, vx = 740 + off, tall = V === 'p' ? 340 : 460; quake(u, last || drop, 12); meadow('#ffd98a', '#e9a35b', '#79b45a', u);
    const n = hits.findIndex(h => u < h), a = n < 0 ? 9 : hits[n], k = n < 0 ? 0 : seg(u, a - .13, a) ** 1.5, rot = n < 0 ? .9 * (1 - io(seg(u, 1.75, 2.1))) : u < .7 ? 0 : mix(-.7, 1.05, k); if (u < drop) put(V, foe, vx, u < .3 ? 'happy' : 'shock', u, {}, -1);
    at(vx, G - 10 + (u < drop ? mix(-1100, 0, seg(u, .3, drop) ** 2) : 0), Math.sin(u * 46) * .09 * ring + (off ? Math.sin(u * 16) * .07 : 0), () => { if (u >= drop) for (const h of [-1, 1]) { const st = off ? Math.max(0, Math.sin(u * 16 * 1 + (h > 0 ? Math.PI : 0))) * 22 : 0; draw(`M${h * 50 - 28} ${24 - st}V${-8 - st}H${h * 50 + 22}Q${h * 50 + 48} ${-4 - st} ${h * 50 + 48} ${24 - st}Z`, SUIT[foe].boot, 6); } oval(0, -tall - 26, 34, 34, null, 20); draw(`M-190 0Q-130 -60 -126 ${-tall * .55}Q-120 ${-tall} 0 ${-tall}Q120 ${-tall} 126 ${-tall * .55}Q130 -60 190 0Z`, GOLD, 9); draw(`M-172 -18Q0 6 172 -18`, null, 8); draw(`M-88 ${-tall * .5}Q-84 ${-tall * .8} -40 ${-tall * .9}`, null, 0); c.strokeStyle = '#ffe39a'; c.lineWidth = 16; c.stroke(path(`M-84 ${-tall * .4}Q-86 ${-tall * .76} -40 ${-tall * .88}`)); });
    if (u > drop) dust(740, u - drop, 11, 1.3); for (const h of hits) { const q = seg(u, h, h + .5); if (q > 0 && q < 1) for (const m of [0, 1]) { c.beginPath(); c.ellipse(740, G - 220, 230 + q * 190 + m * 60, 250 + q * 170 + m * 60, 0, 0, TAU); c.globalAlpha = 1 - q; c.strokeStyle = '#fff'; c.lineWidth = 12; c.stroke(); c.globalAlpha = 1; } }
    put('b', me, 330, u < .7 ? 'calm' : u < 1.8 ? 'angry' : 'happy', u, u < 1.9 ? { front: reach('b', 100, -220), staff: rot, lean: .08 * k } : joy(u, 2)); if (last && u < 2.1) word('Dong!', 560, 220, 150, spring(seg(u, last, last + .15)) * (1 - seg(u, last + .35, last + .48)), '#ffd84a'); if (off) starlets(vx, G - tall - 70, u, 1.2);
  } },

  ride: { length: 2.8, cues: [[.05, 'gallop', .85], [.8, 'huh'], [.95, 'leap'], [1.2, 'gallop', 1.4]], draw(me, foe, u, A, V) {
    const hit = .95, hx = u < hit ? mix(-260, 640, seg(u, 0, hit)) : mix(640, 760, io(seg(u, hit, 1.4))) + 900 * seg(u, 2.1, 2.8) ** 2, go = Math.max(0, u - hit) * 1000, bob = Math.abs(Math.sin(u * 14)) * 26, on = seg(u, hit, 1.3); meadow('#8fd0f2', '#7cc07a', '#5fae5c', u, go);
    const seatY = 215 + bob, sit = [hx - 10, seatY + Math.sin(Math.PI * on) * 230 + (on >= 1 ? Math.abs(Math.sin(u * 14 + .8)) * 30 : 0)];
    if (u < hit) put(V, foe, 700, u < .5 ? 'calm' : 'shock', u, {}, -1); else at(mix(700, sit[0], on), G + 14 - sit[1] * Math.min(1, on * 1.4), Math.sin(u * 14) * .08 + Math.sin(Math.PI * on) * .5, () => who(V, foe, 'shock', u, { swing: .5, phase: u * 14 }), -.82, .82);
    put('n', me, hx, 'calm', u, { phase: u * 14, swing: 1 }, 1, bob); for (let i = 0; i < 4; i++) { const q = (u * 3 + i / 4) % 1; oval(hx - 170 - q * 200, G - 4 - q * 30, 28 * (1 - q), 28 * (1 - q), '#fff', 5); }
    if (u > 1.2) word('Help!', hx + 20, 210, 130, spring(seg(u, 1.2, 1.4)), '#fff');
  } },

  pounce: { length: 2.7, cues: [[.05, 'gallop', .5], [.5, 'leap'], [1.1, 'boot'], [1.12, 'thud'], [1.7, 'boing']], draw(me, foe, u, A, V) {
    const hit = 1.1, k = seg(u, .5, hit), vx = 690, off = seg(u, 1.65, 2.05), hx = u < .5 ? mix(-200, 120, u / .5) : mix(120, vx, k) - 380 * off, y = Math.sin(Math.PI * k * .93) * 520 + (u > hit ? 60 * (1 - off) : 0) + Math.sin(Math.PI * off) * 170, sq = u < hit ? 1 : mix(.16, .55, spring(seg(u, 1.7, 2.1))); quake(u, hit, 24); meadow('#ffd0b8', '#e39a7c', '#79b45a', u);
    put(V, foe, vx, u < .5 ? 'calm' : u < hit ? 'shock' : 'dizzy', u, u < hit ? { nod: -.16 * k } : { swing: 0 }, -1, 0, 0, u < hit ? 1 : mix(1.6, 1.2, seg(u, 1.7, 2.1)), sq); if (u > hit) dust(vx, u - hit, 13, 1.6); if (u > 1.75) starlets(vx, G - 60 - TALL[V] * sq, u, 1.2);
    put('n', me, hx, u > hit && u < 1.6 ? 'shut' : 'calm', u, { phase: u * 14, swing: u < .5 ? 1 : k < 1 ? .7 : 0, ...joy(u, 2.1) }, 1, y, k < 1 ? mix(-.35, .2, k) * (k ? 1 : 0) : 0); bang('Boing!', 400, 270, u, hit, 1.9);
  } },

  bowling: { length: 2.9, cues: [[.25, 'draw'], [.5, 'roll', .85], [1.35, 'strike'], [1.4, 'fall'], [2.3, 'ting']], draw(me, foe, u, A, V) {
    const hit = 1.35, bx = u < .5 ? 330 : mix(330, 720, seg(u, .5, hit)) + Math.max(0, u - hit) * 700, f = seg(u, hit, 2.3); quake(u, hit, 20); meadow('#bfe3f5', '#7fb9c9', '#6bb06a', u); draw(`M380 ${G + 60}L520 ${G - 40}H1200V${G + 60}Z`, '#e9b873', 6);
    const pin = (x, i) => { const q = Math.max(0, u - hit); if (q > 1) return; at(x + q * (260 + i * 190), G + 6 - (q ? Math.sin(Math.min(1, q / .9) * Math.PI) * (300 + i * 90) : 0), q * (9 + i * 3), () => { draw('M-26 0Q-56 -90 -20 -170Q-36 -236 0 -238Q36 -236 20 -170Q56 -90 26 0Z', '#fff'); draw('M-22 -166H22M-21 -150H21', null, 0); c.strokeStyle = '#d9422b'; c.lineWidth = 9; c.stroke(path('M-20 -168H20M-24 -148H24')); }); };
    pin(900, 1); pin(980, 2); if (f <= 0) put(V, foe, 770, u < .5 ? 'calm' : 'shock', u, {}, -1); else fly(770, G, [900, 140], f, () => who(V, foe, 'dizzy', u)); pin(660, 0); twinkle(900, 140, seg(u, 2.3, 2.75));
    put('r', me, 170, u < .3 ? 'calm' : u < hit ? 'angry' : 'happy', u, u < .5 ? { front: reach('r', 150 - 90 * seg(u, .2, .4), -70), lean: -.05 } : u < 1 ? { front: reach('r', 180, -190), lean: .1 } : joy(u, 1.5));
    if (bx < 1300) { shadow(bx, 80); at(bx, G - 62, (bx - 330) / 76, () => { oval(0, 0, 78, 78, '#3b3f8f', 9); for (const [a, b] of [[-14, -34], [16, -36], [2, -10]]) oval(a, b, 9, 9, INK, 0); }); } bang('Strike!', 520, 260, u, hit, 2.3);
  } },

  swallow: { length: 3.0, cues: [[.1, 'steps', .4], [.6, 'creak'], [.8, 'slurp'], [1.35, 'pop'], [1.5, 'munch', .7], [2.35, 'burp']], draw(me, foe, u, A, V) {
    const open = io(seg(u, .5, .75)) * (1 - io(seg(u, 1.25, 1.4))), k = seg(u, .8, 1.3) ** 1.6, x = mix(60, 350, seg(u, 0, .45)), chew = u > 1.45 && u < 2.2 ? Math.sin((u - 1.45) * 26) * .05 : 0, burp = u > 2.35 && u < 2.75; meadow('#c9e8b8', '#8cc47c', '#5fae5c', u);
    const mx = x + 40, my = G - 190; put('r', me, x, u < .5 ? 'calm' : u < 1.4 ? 'angry' : u < 2.2 ? 'shut' : burp ? 'shut' : 'happy', u, { swing: u < .45 ? .7 : 0, phase: u * 13, ...(u > 1.45 ? { front: reach('r', 70, -70), back: reach('r', -70, -70) } : {}) }, 1, 0, 0, 1.12 + chew + (u > 1.4 ? .06 : 0), 1.12 - chew);
    if (open > .02) { oval(mx, my, 100 * open, 118 * open, '#2a2730', 9); c.save(); c.beginPath(); c.ellipse(mx, my, 96 * open, 114 * open, 0, 0, TAU); c.clip(); for (const q of [-60, -20, 20, 60]) draw(`M${mx + q - 18} ${my - 120 * open}v34h36v-34z`, '#fff', 5); oval(mx, my + 96 * open, 60 * open, 40 * open, '#d96a6a', 0); c.restore(); }
    if (u > 1.45 && u < 2.2) for (const h of [-1, 1]) oval(mx + h * 96, my + 24, 30 + chew * 200 * h, 30, me === 'w' ? '#eee6d6' : '#5a5c6b', 7);
    if (k < 1) { if (k) for (let i = 0; i < 5; i++) { const q = (u * 4 + i / 5) % 1; c.beginPath(); c.moveTo(mix(980, mx, q), my + (i - 2) * 70 * (1 - q)); c.lineTo(mix(980, mx, Math.min(1, q + .14)), my + (i - 2) * 70 * (1 - Math.min(1, q + .14))); c.strokeStyle = '#fff'; c.lineWidth = 10; c.stroke(); } if (!k) put(V, foe, 760, u < .5 ? 'calm' : 'shock', u, { lean: u > .7 ? .06 : 0 }, -1); else at(mix(760, mx, k), mix(G - 150, my, k), -k * 1.4, () => { c.translate(0, 160); who(V, foe, 'shock', u); }, -mix(1, .12, k), mix(1, .12, k)); }
    if (u > 1.5 && u < 2.2) word('Yum!', 640, 330, 130, spring(seg(u, 1.5, 1.7)), '#fff'); if (burp) { word('Burp!', 700, 340, 140, spring(seg(u, 2.35, 2.5)), '#baf08a'); oval(mx, my, 26, 22, '#7c1b1b', 6); for (let i = 0; i < 3; i++) { const q = seg(u, 2.35 + i * .06, 2.8 + i * .06); if (q > 0 && q < 1) oval(mx + 60 + q * 200, my - 20 - q * 70 + i * 26, 24 + q * 14, 24 + q * 14, '#d7f0b4', 5); } }
  } },

  sling: { length: 2.8, cues: [[.15, 'creak'], [.7, 'leap'], [.95, 'bonk'], [1.45, 'creak'], [1.9, 'thud']], draw(me, foe, u, A, V) {
    const shot = .72, hit = .95, vx = 760, pull = io(seg(u, .15, .6)) * (u < shot ? 1 : 0), head = { p: 250, n: 390, b: 330, r: 240, q: 350, k: 350 }[V]; quake(u, hit, 9); meadow('#c7e6a8', '#94c46a', '#5fae5c', u);
    const x = 280, hx = 120, hy = -190; put('p', me, x, u < hit ? 'angry' : 'happy', u, u < 1.4 ? { front: reach('p', hx, hy), back: reach('p', 60 - pull * 100, -190 + pull * 10), lean: -.06 * pull } : joy(u, 1.5));
    if (u < 1.4) { const X = x + hx, Y = G + 14 + hy, bx = X - 20 - pull * 170, by = Y - 80 + pull * 20; tube([[X, Y + 30], [X, Y - 40]], 14, '#b98246'); tube([[X, Y - 36], [X - 34, Y - 104]], 13, '#b98246'); tube([[X, Y - 36], [X + 30, Y - 104]], 13, '#b98246'); for (const q of [-34, 30]) { c.beginPath(); c.moveTo(X + q, Y - 104); c.lineTo(bx, by); c.strokeStyle = '#c22f2f'; c.lineWidth = 9; c.stroke(); } if (u < shot) oval(bx, by, 24, 24, '#8a8f9c'); }
    const k = seg(u, shot, hit); if (k > 0 && k < 1) oval(mix(400, vx - 40, k), mix(G - 260, G - head, k), 24, 24, '#8a8f9c'); if (u > hit && u < 1.6) { const q = u - hit; oval(vx - 60 - q * 320, G - head - 200 * Math.sin(Math.min(1, q * 2) * Math.PI) + q * q * 700, 22, 22, '#8a8f9c'); }
    if (u < 1.45) put(V, foe, vx, u < .3 ? 'happy' : u < hit ? 'shock' : 'dizzy', u, u > hit ? { nod: Math.sin(u * 20) * .08 } : {}, -1); else timber(V, foe, vx, u, 1.45, 1.9); if (u > hit && u < 1.9) starlets(vx, G - TALL[V] - 20, u, 1.1); bang('Bonk!', 580, 280, u, hit, 1.8);
  } },

  butt: { length: 2.7, cues: [[.05, 'steps', .3], [.4, 'steps', .5], [.9, 'bonk'], [.95, 'ting'], [1.55, 'creak'], [2.0, 'thud']], draw(me, foe, u, A, V) {
    const hit = .9, k = seg(u, .45, hit) ** 1.7, kick = seg(u, hit, 1.15), ax = mix(mix(-140, 250, seg(u, 0, .35)), 440, k) - 90 * ease(kick), vx = mix(mix(1220, 850, seg(u, 0, .35)), V === 'p' ? 610 : 660, k) + 60 * ease(kick), run = u < .35 || u > .45 && u < hit; quake(u, hit, 18); meadow('#ffd98a', '#e9a35b', '#79b45a', u);
    put(A, me, ax, u < hit ? 'angry' : u < 1.5 ? 'shut' : 'happy', u, { swing: run ? .9 : 0, phase: u * 24, lean: u < hit ? .34 * k : 0, ...(u > hit && u < 1.4 ? { nod: Math.sin(u * 30) * .1 } : joy(u, 1.5)) });
    if (u < 1.55) put(V, foe, vx, u < hit ? 'angry' : 'dizzy', u, { swing: run ? .9 : 0, phase: u * 24, lean: u < hit ? .34 * k : Math.sin(u * 14) * .1 }, -1); else timber(V, foe, vx, u, 1.55, 2.0); if (u > .35 && u < hit) for (const x of [ax - 90, vx + 90]) oval(x, G - 6, 30 * (1 - k), 22 * (1 - k), '#fff', 5);
    if (u > hit) starlets(vx, G - TALL[V] - 10, u, u < 1.9 ? 1.1 : .01); bang('Clonk!', 540, 330, u, hit, 1.75);
  } },

  slice: { run: [1.75, 5.35, 1.3], length: 6.3, cues: [[.1, 'march', 1.65], [2.0, 'huh'], [2.3, 'draw'], [3.0, 'slice'], [3.75, 'creak'], [4.25, 'thud'], [4.95, 'thud2'], [5.3, 'tada']], draw(me, foe, u, A, V) {
    const hit = 3.02, sh = u > 4.22 ? (1 - seg(u, 4.22, 4.5)) * 12 : 0; c.translate(0, Math.sin(u * 80) * sh); meadow('#8fd0f2', '#7cc07a', '#5fae5c', u);
    const walk = seg(u, .05, 1.75), kx = mix(-190, 150, walk) + 745 * io(seg(u, 2.8, hit)), on = u < 1.75 ? 1 : 0, face = u < 2.05 ? 'calm' : u < hit ? 'angry' : u < 4.9 ? 'shut' : 'happy';
    const d = u < 3.65 ? 0 : (seg(u, 3.65, 4.25)) ** 2.2, tip = u < 4.6 ? 0 : 1.5 * seg(u, 4.6, 4.95) ** 2, hx = 520, Z = .85, mood = u < 1.95 ? 'calm' : u < hit ? 'shock' : u < 3.45 ? 'shock' : 'dizzy';
    const graze = 1 - io(seg(u, 1.7, 2.0)), H = () => horse({ side: foe, t: u, graze, face: u > hit + .2 && u < hit + .34 ? 'shut' : mood, chew: 1 });
    shadow(hx, 170); if (u < hit) at(hx, G, u > 2 ? Math.sin(u * 45) * .012 : 0, H, Z, Z); else at(hx, G, 0, () => halves(H, 0, 0, d, 1, tip), Z, Z);
    // the blade goes back over the shoulder, then through
    const back = io(seg(u, 2.2, 2.6)), cut = seg(u, 2.86, hit), rest = io(seg(u, 3.2, 3.6)), blade = u < hit ? mix(mix(.5, -1.0, back), 1.95, cut ** 1.5) : mix(1.95, .12, rest), hand = u < hit ? [mix(mix(110, 40, back), 172, cut), mix(mix(-190, -372, back), -170, cut)] : [mix(172, 112, rest), mix(-170, -190, rest)], elbow = [mix(94, 118, back * (1 - cut)), mix(-176, -290, back * (1 - cut))];
    const twirl = u > 5 ? Math.sin((u - 5) * 14) * .22 : 0;
    shadow(kx, 120); at(kx, G + 14, 0, () => (A === 'q' ? queen : king)({ side: me, phase: u * 9.5, swing: on * .75, face, blade, front: [elbow, hand], back: u > 4.9 ? [[-150, -180], [-6, -286]] : [[-104, -170], [-86, -128 + Math.sin(u * 9.5) * 14 * on]], lean: u < 2.75 ? Math.sin(u * 9.5) * .02 * on - .06 * back : u < hit ? .1 : .1 * (1 - seg(u, 3.9, 4.3)), stache: twirl, blow: cut * (1 - rest), nod: u > 5 ? Math.sin(u * 7) * .05 : 0 }));
    flash(hx + 10, G - 215, -.32, seg(u, hit - .04, hit + .3)); if (u > hit + .1 && u < 3.62) word('…', hx - 60, 380, 150, spring(seg(u, hit + .1, hit + .35)), '#fff', 0);
    if (u > 1.95 && u < 2.75) word('?!', hx - 170, 400, 130, spring(seg(u, 1.95, 2.2)), '#ffd84a'); if (d >= 1) { dust(hx - 200, u - 4.25); if (u > 4.95) dust(hx - 40, u - 4.95); starlets(hx - 385, G - 130, u, .9); }
  } },

  chase: { run: [1.0, 5.1, 1.45], length: 6.0, cues: [[.1, 'whistle', .9], [1.05, 'huh'], [1.4, 'chase', 2.1], [3.45, 'leap'], [3.95, 'slice'], [4.75, 'pants'], [5.05, 'run']], draw(me, foe, u, A, V) {
    const hit = 3.95, run = seg(u, 1.35, 1.6) * (1 - seg(u, 3.6, hit)), go = u > 1.35 ? 1150 * (Math.min(u, hit - .1) - 1.35) : 0; meadow('#ffd98a', '#e9a35b', '#79b45a', u, go);
    const px = mix(mix(760, 690, seg(u, 0, 1)), 800, io(seg(u, 1.4, 2.3))) + Math.sin(u * 3.3) * 30 * run - 60 * io(seg(u, 3.2, 3.8)) - 230 * io(seg(u, 3.5, hit)), jump = Math.sin(Math.PI * seg(u, 1.05, 1.32)) * 90, off = u > 5.05 ? -((u - 5.05) ** 1.5) * 900 : 0;
    const drop = ease(seg(u, 4.7, 4.85)), pants = u > 4.7, scared = u > 1.05;
    // the pawn; his helmet and his trousers are what gets cut
    shadow(px + off, 70); at(px + off, G + 18 - jump, 0, () => { const bald = u > hit + .05; (V === 'b' ? bishop : pawn)({ side: foe, phase: u * (u < 1 ? 8 : 26), swing: u < 1 ? .5 : u < 1.32 ? 0 : u < hit ? 1 : u > 5.05 ? 1 : 0, lean: u < hit && u > 1.35 ? .16 : u > 5.05 ? .16 : 0, face: u < 1.05 ? 'happy' : u < hit ? 'shock' : u < 4.4 ? 'shut' : 'shock', back: scared && (u < hit || u > 5.05) ? [[-90, -170], [-96, -262 + Math.sin(u * 30) * 24]] : pants ? [[-70, -100], [-26, -56]] : [[-66, -100], [-60, -64]], front: scared && (u < hit || u > 5.05) ? [[90, -170], [96, -262 - Math.sin(u * 30) * 24]] : pants ? [[70, -100], [26, -56]] : [[66, -100], [60, -64]] });
      if (drop) { if (V === 'b') c.scale(1.45, 1.35); draw('M-60 -94Q0 -78 60 -94L62 -34Q30 -26 6 -34L0 -46L-6 -34Q-30 -26 -62 -34Z', '#fff', 6); for (const [x, y] of [[-34, -62], [6, -66], [38, -58]]) at(x, y, 0, () => draw('M0 8Q-13 -2 -7 -9Q-1 -12 0 -5Q1 -12 7 -9Q13 -2 0 8Z', '#d9422b', 0)); draw('M-46 -8Q0 8 46 -8L50 8Q0 24 -50 8Z', SUIT[foe].cloth, 6); } }, u > 5.05 ? -1 : 1);
    const qx = u < 3.45 ? mix(-230, 250, ease(seg(u, 1.0, 1.45))) + 110 * io(seg(u, 1.8, 3.3)) + Math.sin(u * 4.1) * 18 * run : mix(360, 890, io(seg(u, 3.45, hit))), up = Math.sin(Math.PI * seg(u, 3.45, hit)) * 300, k = seg(u, 3.72, hit), done = u > hit;
    const blade = done ? mix(2.0, .1, io(seg(u, 4.3, 4.7))) : up ? mix(-.9, 2.0, k ** 1.6) : -.35 + Math.sin(u * 14) * .3, hand = done ? [mix(150, 96, seg(u, 4.3, 4.7)), mix(-150, -250, seg(u, 4.3, 4.7))] : [mix(96, 150, k), mix(-392 + Math.sin(u * 14) * 12, -150, k)];
    if (u > .95) { shadow(qx, 100 - up * .15); at(qx, G + 30 - up, 0, () => (A === 'k' ? king : queen)({ side: me, phase: u * 23, swing: up ? .6 : done ? 0 : run, lean: done ? 0 : up ? .2 : .12 * run, face: done ? u > 4.7 ? 'happy' : 'shut' : 'angry', blade, front: [[mix(110, 120, k), mix(-300, -230, k)], hand], back: done && u > 4.75 ? [[-110, -200], [-52, -186]] : [[-100, -230], [-120, -290 + Math.sin(u * 23) * 20 * run]], blow: run, nod: u > 4.75 ? Math.sin(u * 13) * .06 : 0 }), 1, done ? 1 - .1 * (1 - seg(u, hit, hit + .25)) : 1); }
    if (u < 1) for (let i = 0; i < 2; i++) { const q = (u * 1.1 + i / 2) % 1; c.globalAlpha = Math.sin(Math.PI * q); word('♪', px + 90 + Math.sin(q * 6 + i) * 20, 560 - q * 130, 84, 1, '#fff'); c.globalAlpha = 1; }
    if (u > 1.05 && u < 1.6) word('!', px, 420, 190, spring(seg(u, 1.05, 1.25)), '#ff6a4a'); if (run) { for (let i = 0; i < 4; i++) { const q = (u * 3 + i / 4) % 1; oval(px - 70 - q * 190, G - 4 - q * 24, 24 * (1 - q), 24 * (1 - q), '#fff', 5); oval(px + 10 - q * 160, 560 - Math.sin(q * Math.PI) * 70 + i * 12, 9 * (1 - q * .5), 13 * (1 - q * .5), '#7cc4ff', 4, -1); } }
    flash(px, G - 90, .1, seg(u, hit - .04, hit + .3)); if (u > 4.85 && u < 5.7) word('Oops!', px, V === 'b' ? 350 : 470, 130, spring(seg(u, 4.85, 5.1)), '#fff');
  } },

  boot: { length: 7.0, cues: [[.15, 'gulp'], [.9, 'wind'], [1.75, 'boot'], [1.9, 'fall'], [3.05, 'ting'], [3.1, 'march', 1.5], [4.75, 'pop'], [5.2, 'tada']], draw(me, foe, u, A, V) {
    const kick = 1.78, sh = u > kick ? (1 - seg(u, kick, kick + .4)) * 22 : 0; c.translate(Math.sin(u * 85) * sh, Math.cos(u * 70) * sh); meadow('#b9a7e8', '#8f7ccf', '#5fae5c', u);
    const f = seg(u, kick, 3.0), x0 = 610, r = u > kick;
    // the loser leaves by air; his crown stays behind
    const cy = r ? Math.min(G - 8, G - 380 - Math.sin(Math.min(1, seg(u, kick, 2.35)) * Math.PI * .9) * 160 + seg(u, kick, 2.35) ** 2 * 520) : 0, spin = Math.exp(-Math.max(0, u - 2.35) * 2.2), lift = io(seg(u, 4.45, 4.8)), kx = mix(-200, 610, seg(u, 3.05, 4.35)), on = u > 3.05 && u < 4.35 ? 1 : 0;
    if (!r) { shadow(x0, 120); at(x0, G + 14, 0, () => king({ side: foe, face: 'shock', swing: 0, lean: Math.sin(u * 38) * .012, front: [[104, -250], [70, -318]], back: [[-110, -250], [-46, -318]], nod: Math.sin(u * 2.4) * .16 }), -1, 1); for (let i = 0; i < 4; i++) { const q = (u * 1.7 + i / 4) % 1; oval(x0 - 90 + (i % 2) * 180 + (i % 2 ? 1 : -1) * q * 50, 440 + q * 120, 9, 13, '#7cc4ff', 4); } }
    else if (f < 1) at(mix(x0, 860, f), mix(G - 200, 215, ease(f)), f * 15, () => { c.translate(0, 210); king({ side: foe, bare: 1, face: 'dizzy', front: [[120, -260], [170, -330]], back: [[-120, -260], [-170, -330]], swing: .9, phase: u * 30 }); }, mix(1, .05, ease(f)), mix(1, .05, ease(f)));
    // a very large boot
    const b = u < kick ? mix(-560, 330, seg(u, 1.45, kick) ** 3) + -70 * Math.sin(seg(u, .9, 1.45) * Math.PI) : mix(330, -620, io(seg(u, 2.05, 2.7))); if (u > .85 && u < 2.75) at(b, 610, r ? -.12 : .06, () => { draw('M-420 -330H-60V40Q40 58 150 76Q250 96 246 190H-420Z', SUIT[me].boot, 9); draw('M-420 190H252V228H-420Z', INK, 9); draw('M-420 -330H-50V-250H-420Z', me === 'w' ? '#f5f1e6' : '#3a3b47', 9); for (const y of [-170, -100, -30]) { c.beginPath(); c.moveTo(-150, y); c.lineTo(-66, y + 14); c.strokeStyle = GOLD; c.lineWidth = 16; c.stroke(); } });
    if (r && u < kick + .75) { const k = spring(seg(u, kick, kick + .2)) * (1 - seg(u, kick + .55, kick + .75)); at(460, 330, u, () => { c.beginPath(); for (let i = 0; i < 22; i++) { const a = i * TAU / 22, q = i % 2 ? 105 : 190; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); pen('#ffd84a', 8); }, k, k); word('Boot!', 460, 365, 110, k, '#fff'); }
    if (f >= 1 && u < 3.6) at(860, 215, u * 2, () => { const q = Math.sin(Math.PI * seg(u, 3.0, 3.55)) * 80; if (q > 1) { c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, z = i % 2 ? q * .22 : q; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * z, Math.sin(a) * z); } c.closePath(); pen('#fff', 5); } });
    if (r && !lift) { shadow(x0 + 140, 66); crown(x0 + 140, Math.min(G - 4, cy), .95, u < 2.35 ? u * 11 : Math.sin(u * 22) * .35 * spin); }
    if (u > 3.0) { shadow(kx, 120); const s = seg(u, 4.7, 4.95); at(kx, G + 14, u > 4.3 && u < 4.6 ? .1 * Math.sin(Math.PI * seg(u, 4.3, 4.6)) : 0, () => king({ side: me, phase: u * 10, swing: on * .75, face: u < 4.4 ? 'calm' : 'happy', second: s ? 12 * (1 - spring(s)) + .01 : 0, front: u > 4.3 ? [[130, -260], u < 4.95 ? [mix(120, 60, lift), mix(-90, -470, lift)] : [112, -150]] : [[96, -170], [88, -128]], back: u > 5 ? [[-150, -180], [-6, -286]] : [[-104, -170], [-86, -128]], stache: u > 5 ? Math.sin((u - 5) * 14) * .24 : 0, nod: u > 5 ? Math.sin(u * 7) * .05 : 0 })); if (lift && u < 4.7) crown(kx + mix(120, 40, lift), G + mix(-90, -500, lift), .95, .1); if (u > 5) starlets(kx + 6, G - 560, u, 1.5); }
    if (u > 5.2) word('Checkmate', S / 2, 210, 150, spring(seg(u, 5.2, 5.5)), '#ffd84a', -.03);
  } },
  cannon: { run: [1.2, 4.6, 1.3], length: 5.6, cues: [[.05, 'stomp', 1.2], [1.35, 'creak'], [1.6, 'fuse', .95], [1.9, 'huh'], [2.6, 'boot'], [2.75, 'fall'], [3.95, 'ting'], [4.3, 'cough'], [4.7, 'tada']], draw(me, foe, u, A, V) {
    const hit = 2.6, sh = u > hit ? (1 - seg(u, hit, hit + .5)) * 24 : u < 1.25 ? Math.abs(Math.sin(u * 8)) ** 8 * 9 : 0; c.translate(Math.sin(u * 85) * sh, Math.cos(u * 70) * sh); meadow('#f7b7a3', '#d98a6a', '#79b45a', u);
    const on = u < 1.2 ? 1 : 0, x = mix(-200, 255, seg(u, 0, 1.2)) - 50 * seg(u, hit, hit + .08) * (1 - io(seg(u, hit + .1, hit + .6))), mouth = io(seg(u, 1.35, 1.6)) * (1 - io(seg(u, 3.6, 3.9))), shot = u > hit, f = seg(u, hit + .1, 3.95), vx = 820;
    if (f <= 0) { shadow(vx, 110); at(vx, G + 14, 0, () => who(V, foe, u > 1.9 ? 'shock' : 'calm', u, { lean: u > 1.9 ? Math.sin(u * 40) * .02 : 0 }), u > 1.85 ? -1 : 1, 1); } else fly(vx, G, [905, 190], f, () => who(V, foe, 'dizzy', u, { swing: .8, bare: 0 })); twinkle(905, 190, seg(u, 3.95, 4.45));
    shadow(x, 130); at(x, G + 14, 0, () => rook({ side: me, phase: u * 8, swing: on * .7, face: u < 1.3 ? 'calm' : u < hit ? 'angry' : u < 4.3 ? 'shut' : 'happy', mouth, recoil: shot ? 1 - seg(u, hit, hit + .5) : 0, soot: u > hit && u < 5.4, front: u > 4.6 ? [[150, -200], [140, -290]] : [[136, -120], [122, -84]], back: [[-136, -120], [-122, -84]], lean: shot ? -.1 * (1 - seg(u, hit, hit + .5)) : 0 }));
    if (u > 1.6 && !shot) for (let i = 0; i < 6; i++) { const q = (u * 5 + i / 6) % 1, a = noise(i) * TAU; oval(x - 60 + Math.cos(a) * q * 60, 440 + Math.sin(a) * q * 60, 9 * (1 - q), 9 * (1 - q), i % 2 ? '#ffd84a' : '#ff7a3c', 3); }
    if (shot && f <= 0) oval(mix(x + 130, vx, seg(u, hit, hit + .1)), G - 176, 34, 34, INK); if (shot && u < 3.7) for (let i = 0; i < 9; i++) { const d = u - hit, q = (70 + noise(i) * 60) * Math.min(1, d * 7) * (1 - seg(u, 3, 3.7)); if (q > 4) oval(x + 170 + noise(i + 4) * 230 * (1 - Math.exp(-d * 5)), G - 190 - d * 90 + (noise(i + 8) - .5) * 170, q, q, i % 3 ? '#fff' : '#e4e0dc', 6); }
    bang('Boom!', 560, 300, u, hit, 3.7); if (u > 1.9 && u < 2.55) word('?!', vx, G - TALL[V] - 30, 130, spring(seg(u, 1.9, 2.1)), '#ffd84a'); if (u > 4.3 && u < 5) for (let i = 0; i < 3; i++) { const q = seg(u, 4.3 + i * .1, 4.9 + i * .1); if (q > 0 && q < 1) oval(x + 70 + q * 120, G - 190 - q * 90 - i * 16, 26 * (1 - q * .4), 26 * (1 - q * .4), '#fff', 5); }
  } },

  kick: { run: [.75, 4.2, 1.3], length: 5.0, cues: [[.05, 'gallop', 1.15], [1.35, 'huh'], [2.25, 'leap'], [2.6, 'boot'], [2.75, 'fall'], [3.95, 'ting'], [4.1, 'tada']], draw(me, foe, u, A, V) {
    const hit = 2.62, sh = u > hit ? (1 - seg(u, hit, hit + .35)) * 20 : 0; c.translate(Math.sin(u * 85) * sh, Math.cos(u * 70) * sh); meadow('#a8dcc8', '#6fb58c', '#5fae5c', u);
    const x = mix(-280, 395, ease(seg(u, 0, 1.25))), turn = Math.cos(Math.PI * io(seg(u, 1.45, 1.8))), f = seg(u, hit + .02, 3.95), vx = 800, rear = .16 * Math.sin(Math.PI * seg(u, 2.0, 2.4)) - .52 * io(seg(u, 2.42, hit)) * (1 - io(seg(u, 2.95, 3.3)));
    if (f <= 0) { shadow(vx, 110); at(vx, G + 14, 0, () => who(V, foe, u > 2.1 ? 'shock' : 'calm', u, { nod: u > 1.35 && u < 2.1 ? .12 : 0 }), -1, 1); } else fly(vx, G, [930, 170], f, () => who(V, foe, 'dizzy', u, { swing: .8 })); twinkle(930, 170, seg(u, 3.95, 4.45));
    shadow(x, 170); at(x, G + 6 - (u < 1.25 ? Math.abs(Math.sin(u * 14)) * 26 : 0), 0, () => { c.scale(Math.abs(turn) < .1 ? -.1 : -turn, 1); c.translate(-92, 0); c.rotate(rear); c.translate(92, 0); horse({ side: me, t: u, phase: u * 14, swing: u < 1.25 ? 1 : 0, face: u > 1.8 && u < 3.2 ? 'shut' : 'calm', nod: u > 4 ? Math.sin(u * 9) * .16 : 0 }); }, .9, .9);
    if (u > 1.35 && u < 2.1) word('?', vx - 20, G - TALL[V] - 30, 140, spring(seg(u, 1.35, 1.55)), '#fff'); bang('Kick!', 640, 330, u, hit, 3.55);
  } },

  bonk: { run: [1.2, 4.4, 1.3], length: 5.6, cues: [[.05, 'stroll', 1.5], [2.0, 'leap'], [2.55, 'bonk'], [3.6, 'boing'], [3.9, 'waddle', 1.2], [4.8, 'tada']], draw(me, foe, u, A, V) {
    const hit = 2.55, sh = u > hit ? (1 - seg(u, hit, hit + .3)) * 14 : 0; c.translate(0, Math.sin(u * 80) * sh); meadow('#c7d6f5', '#93a9dc', '#6bb06a', u);
    const on = u < 1.5 ? 1 : 0, x = mix(-180, 330, seg(u, .05, 1.5)), up = io(seg(u, 1.95, 2.3)), cut = seg(u, 2.42, hit), rest = io(seg(u, 3.1, 3.5)), vx = 660, flat = u < hit ? 1 : mix(.2 + Math.exp(-(u - hit) * 5) * Math.sin((u - hit) * 34) * .1, .34, spring(seg(u, 3.6, 3.95))), off = u > 3.95 ? (u - 3.95) * 330 : 0;
    shadow(vx + off, 110 + (1 - flat) * 50); at(vx + off, G + 14, off ? Math.sin(u * 16) * .06 : 0, () => who(V, foe, u < 2.0 ? 'calm' : u < hit ? 'shock' : u < 3.6 ? 'dizzy' : 'shut', u, u > hit ? { swing: off ? .8 : 0, phase: u * 16 } : {}), (u < 3.9 ? -1 : 1) * (u < hit ? 1 : 1.38), flat);
    const rot = mix(mix(0, -.75, up), 1.12, cut ** 1.4) * (1 - rest), hand = [mix(mix(96, 40, up), 120, cut) * (1 - rest) + 96 * rest, mix(mix(-150, -330, up), -250, cut) * (1 - rest) - 150 * rest];
    shadow(x, 105); at(x, G + 14, 0, () => bishop({ side: me, phase: u * 9, swing: on * .7, face: u < 1.9 ? 'happy' : u < hit ? 'angry' : u < 3.6 ? 'shut' : 'happy', staff: rot, front: [[mix(90, 100, up), mix(-160, -270, up * (1 - rest))], hand], back: [[-88, -150], [-72, -104]], lean: .12 * cut * (1 - rest), nod: u > 4.2 ? Math.sin(u * 8) * .08 : 0 }));
    bang('Bonk!', 700, 330, u, hit, 3.45); if (u > hit && u < 3.6) starlets(vx, G - 150, u, 1.3); if (u > 4.2) for (let i = 0; i < 2; i++) { const q = (u * 1.1 + i / 2) % 1; c.globalAlpha = Math.sin(Math.PI * q); word('♪', x + 130 + Math.sin(q * 6 + i) * 20, 400 - q * 130, 84, 1, '#fff'); c.globalAlpha = 1; }
  } },

  hammer: { run: [1.05, 4.7, 1.35], length: 6.0, cues: [[.05, 'whistle', .9], [1.15, 'laugh', .8], [2.05, 'draw'], [2.75, 'bonk'], [3.3, 'bonk'], [3.95, 'bonk2'], [4.8, 'tada']], draw(me, foe, u, A, V) {
    const hits = [2.75, 3.3, 3.95], last = hits.findLast(h => u >= h), sh = last ? (1 - seg(u, last, last + .25)) * 16 : 0; c.translate(0, Math.sin(u * 80) * sh); meadow('#bfe3f5', '#7fb9c9', '#6bb06a', u);
    const on = u < .95 ? 1 : 0, x = mix(-140, 330, seg(u, 0, .95)), vx = 690, deep = TALL[V] - (V === 'n' ? 250 : 105), sunk = hits.reduce((d, h, i) => d + [.3, .3, .4][i] * ease(seg(u, h, h + .1)), 0) * deep, laugh = u > 1.1 && u < 2.0;
    if (sunk) { oval(vx, G + 10, 150, 26, '#7a5233', 7); } else shadow(vx, 120);
    c.save(); if (sunk) { c.beginPath(); c.moveTo(-100, -200); c.lineTo(1200, -200); c.lineTo(1200, G + 10); c.lineTo(vx + 146, G + 10); c.ellipse(vx, G + 10, 146, 24, 0, 0, Math.PI); c.lineTo(-100, G + 10); c.closePath(); c.clip(); }
    at(vx, G + 14 + sunk, 0, () => who(V, foe, laugh ? 'happy' : u < 2.2 ? 'calm' : u < hits[0] ? 'shock' : u < 4.6 ? 'dizzy' : 'shut', u, { ...(u > 2.75 ? { front: undefined, back: undefined } : {}), lean: laugh ? Math.sin(u * 26) * .03 : 0 }), -1, 1); c.restore();
    const n = hits.findIndex(h => u < h), a = n < 0 ? 9 : hits[n], b = n > 0 ? hits[n - 1] : 2.2, lift = n < 0 ? 0 : io(seg(u, b + (n ? .12 : 0), a - .14)), fall = n < 0 ? 1 : seg(u, a - .12, a) ** 1.6, got = seg(u, 2.05, 2.25), end = io(seg(u, 4.35, 4.7)), rot = u < 2.25 ? -.5 : n < 0 ? mix(1.12, -.18, end) : mix(n ? 1.12 : -.5, -.75, lift) + fall * (1.12 + .75), hy = mix(-190, -230, lift * (1 - fall)) + 60 * end, stand = sunk * .22;
    shadow(x, 70); at(x, G + 18, 0, () => { const pose = got ? { front: [[70, -150], [64, hy]], back: [[-10, -120], [44, hy + 40]] } : { front: [[66, -100], [60, -64]], back: [[-66, -100], [-60, -64]] }; if (got) mallet(60, hy, rot, got * 1.05); pawn({ side: me, phase: u * 9, swing: on * .7, face: u < 1.1 ? 'happy' : u < 2 ? 'calm' : u < 4.4 ? 'angry' : 'happy', nod: u > 1.1 && u < 2 ? -.18 : 0, lean: got * .1 * (1 - end), ...pose }); });
    if (laugh) for (let i = 0; i < 2; i++) word('Ha!', vx - 150 + i * 250, G - TALL[V] - 20 - i * 40 + Math.sin(u * 20 + i) * 8, 100, spring(seg(u, 1.12 + i * .22, 1.35 + i * .22)), '#fff', i ? .1 : -.14); if (last && u < last + .4) star(vx - 20, G - TALL[V] + sunk - 6, 110 * (1 - seg(u, last, last + .4)), '#ffd84a', 9, u); if (u > 4.0) starlets(vx, G - 170, u, 1.2);
  } },

  brawl: { run: [.7, 4.5, 1.35], length: 5.4, cues: [[.05, 'march', .9], [1.0, 'huh'], [1.4, 'leap'], [1.65, 'fight', 1.95], [3.65, 'pop'], [3.9, 'thud2'], [4.5, 'tada']], draw(me, foe, u, A, V) {
    const go = u > 1.65 && u < 3.65, sh = go ? 7 : 0; c.translate(Math.sin(u * 60) * sh, Math.cos(u * 73) * sh); meadow('#ffd0b8', '#e39a7c', '#79b45a', u);
    const inn = seg(u, 0, .9), on = u < .9 ? 1 : 0, jump = seg(u, 1.4, 1.7), arc = Math.sin(Math.PI * jump * .6) * 170, face = u < .9 ? 'calm' : 'angry';
    if (u < 1.7) for (const [t, side, h, x0] of [[V, foe, -1, 1270], [A, me, 1, -190]]) { const x = mix(mix(x0, 540 + h * -250, inn), 540, jump); shadow(x, 110); at(x, G + 14 - arc, h * jump * .35, () => who(t, side, face, u, { phase: u * 10, swing: on * .7, lean: u > .9 ? .08 + Math.sin(u * 30) * .01 : 0 }), h, 1); }
    if (u > .95 && u < 1.6) { word('Grr!', 540, 330, 130, spring(seg(u, .95, 1.15)), '#ff6a4a'); }
    if (u > 1.6 && u < 3.9) { const k = spring(seg(u, 1.6, 1.8)) * (1 - ease(seg(u, 3.6, 3.9))), cx = 540 + Math.sin(u * 9) * 50, cy = G - 200 + Math.sin(u * 13) * 14;
      shadow(cx, 230 * k); at(cx, cy, 0, () => { for (let i = 0; i < 5; i++) { const a = u * 7 + i * TAU / 5 + noise(i), r = 215 + Math.sin(u * 17 + i * 2) * 38, s = SUIT[i % 2 ? me : foe]; tube([[0, 0], [Math.cos(a) * r * .6, Math.sin(a) * r * .5], [Math.cos(a) * r, Math.sin(a) * r * .8]], 38, s.cloth); oval(Math.cos(a) * r, Math.sin(a) * r * .8, 27, 27, SKIN); }
        for (let i = 0; i < 13; i++) { const a = i * TAU / 13 + u * 3 * (i % 2 ? 1 : -1), r = 105 + noise(i) * 55 + Math.sin(u * 14 + i) * 16, q = 70 + noise(i + 5) * 40; oval(Math.cos(a) * r, Math.sin(a) * r * .75, q, q, '#fff', 7); } c.fillStyle = '#fff'; c.beginPath(); c.ellipse(0, 0, 175, 130, 0, 0, TAU); c.fill();
        for (let i = 0; i < 4; i++) { const q = (u * 1.7 + i / 4) % 1, a = noise(i + Math.floor(u * 1.7 + i / 4) * 7) * TAU; star(Math.cos(a) * q * 360, Math.sin(a) * q * 300, 40 * (1 - q) + 10, ['#ffd84a', '#ff6a4a'][i % 2], 6, q * 6); }
        const n = Math.floor(u * 5); word(['Pow!', 'Bam!', 'Zap!', 'Ouch!'][n % 4], (noise(n) - .5) * 220, 30 + (noise(n + 9) - .5) * 130, 120, 1, n % 2 ? '#ff6a4a' : '#ffd84a', (noise(n + 3) - .5) * .5); }, k, k); }
    if (u > 3.68) { const a = seg(u, 3.68, 3.95), y = seg(u, 3.68, 3.9); shadow(790, 170); at(mix(600, 610, y), G + (V === 'n' ? -60 : 6) - Math.sin(Math.PI * y) * 120, mix(.5, 1.5, y), () => who(V, foe, 'dizzy', 0, { swing: 0 }), 1, 1); starlets(660 + TALL[V] * .4, G - 190, u, 1.2); shadow(280, 110); at(280, G + 14, 0, () => who(A, me, u < 4.4 ? 'shut' : 'happy', u, u < 4.4 && A !== 'n' ? { nod: Math.sin(u * 22) * .05 } : { nod: Math.sin(u * 8) * .06 }), 1, spring(a) || .01); if (u > 3.9) dust(780, u - 3.9); }
  } },

  trap: { length: 6.6, cues: [[.15, 'gulp'], [1.5, 'creak'], [1.75, 'pop'], [2.55, 'drop'], [3.55, 'thud'], [3.9, 'ting'], [4.7, 'tada']], draw(me, foe, u) {
    const open = seg(u, 1.72, 1.86), vx = 700, gone = seg(u, 2.55, 3.05), sh = u > 3.55 ? (1 - seg(u, 3.55, 3.9)) * 16 : 0; c.translate(0, Math.sin(u * 80) * sh); meadow('#b9a7e8', '#8f7ccf', '#5fae5c', u);
    if (open) { oval(vx, G + 14, 170 * open, 38 * open, INK, 9); at(vx + 170, G + 14, 0, () => draw(`M0 -30Q${60 * open} -20 ${70 * open} ${60 * open}L0 30Z`, '#8c5a34')); } else { oval(vx, G + 14, 170, 38, '#8c5a34', 8); }
    const lever = -.55 + 1.1 * io(seg(u, 1.45, 1.72)); at(330, G - 6, lever, () => { tube([[0, 0], [0, -190]], 16, '#c9ced6'); oval(0, -200, 26, 26, '#d9422b'); }); draw(`M270 ${G + 14}V${G - 30}H390V${G + 14}Z`, '#6b5a4c');
    c.save(); if (open) { c.beginPath(); c.moveTo(-100, -400); c.lineTo(1200, -400); c.lineTo(1200, G + 14); c.lineTo(vx + 166, G + 14); c.ellipse(vx, G + 14, 166, 36, 0, 0, Math.PI); c.lineTo(-100, G + 14); c.closePath(); c.clip(); }
    if (gone < 1) { if (!open) shadow(vx, 120); at(vx, G + 18 + gone ** 2 * 900, 0, () => king({ side: foe, bare: gone > 0, face: u < 1.75 ? 'calm' : u < 2.2 ? 'shut' : 'shock', swing: 0, lean: u > 1.9 && u < 2.55 ? Math.sin(u * 30) * .015 : 0, front: u > 2.2 ? [[120, -260], [110, -360 + Math.sin(u * 40) * 14]] : [[96, -170], [88, -128]], back: u > 2.2 ? [[-120, -260], [-110, -360 - Math.sin(u * 40) * 14]] : [[-104, -170], [-86, -128]], nod: u > 1.75 && u < 2.2 ? .14 : 0 }), -1, 1); }
    if (gone > 0) { const d = u - 2.55, y = u < 3.3 ? G - 380 - Math.sin(Math.min(1, d / .5) * Math.PI) * 30 : G - 380 + (u - 3.3) ** 2 * 2600; if (y < G + 100) crown(vx, y, 1, Math.sin(u * 9) * .16); } c.restore();
    if (u > 3.55 && u < 4.5) dust(vx, u - 3.55, 9, .9); const happy = u > 3.9;
    shadow(190, 120); at(190, G + 14, 0, () => king({ side: me, face: happy ? 'happy' : u > 1.4 && u < 1.8 ? 'angry' : 'calm', front: u < 2.1 ? [[130, -230], [140 + Math.sin(lever) * 195, -8 - Math.cos(lever) * 195]] : [[112, -170], [92, -128]], back: happy ? [[-150, -180], [-6, -286]] : [[-104, -170], [-86, -128]], stache: happy ? Math.sin((u - 3.9) * 14) * .24 : 0, nod: happy ? Math.sin(u * 7) * .05 : 0 }));
    if (u > 1.85 && u < 2.5) word('…', vx, G - 520, 150, spring(seg(u, 1.85, 2.05)), '#fff', 0); if (u > 4.7) word('Checkmate', S / 2, 210, 150, spring(seg(u, 4.7, 5)), '#ffd84a', -.03);
  } },
};
// The long scenes are shown from a later start and a little faster: [from, to, speed].
for (const q of Object.values(SCENES)) if (q.run) q.length = (q.run[1] - q.run[0]) / q.run[2];
// Which scenes fit a capture: those of the piece itself, and those anybody can do.
const OWN = { p: ['sling', 'butt', 'hammer'], n: ['kick', 'ride', 'pounce'], b: ['bonk', 'bell', 'frog'], r: ['cannon', 'bowling', 'swallow'], q: ['kiss', 'twister', 'frog', 'chase', 'slice'], k: ['stamp', 'slice', 'chase', 'butt'] };
const ANY = ['gift', 'banana', 'balloon', 'pie', 'weight', 'rug', 'seesaw', 'brawl'], HANDS = ['balloon', 'pie', 'rug', 'weight'];
export const fits = (by, took) => ({ own: OWN[by].filter(id => (id !== 'slice' || took === 'n') && (id !== 'chase' || 'pb'.includes(took)) && (id !== 'hammer' || took !== 'p')), any: ANY.filter(id => by !== 'n' || !HANDS.includes(id)) });
export function scene(ctx, id, me, foe, u, A = 'k', V = 'n', place = 0) { const q = SCENES[id]; c = ctx; spot = place; c.save(); c.beginPath(); c.rect(0, 0, S, S); c.clip(); u = clamp(u, 0, q.length); q.draw(me, foe, q.run ? q.run[0] + u * q.run[2] : u, A, V); c.restore(); }
