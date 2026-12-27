import { TROPHIES, merge } from './trophies.js';
import { SAMPLE, FOUND } from './rarity.js';
import { PAPER, loadPieces, story, cues, drawPoster, drawStage, drawWall } from './scene.js';
import { player } from './sound.js';
import { save } from './share.js';

const $ = id => document.getElementById(id), store = chrome.storage.local;
const byId = Object.fromEntries(TROPHIES.map(t => [t.id, t]));
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const count = (n, one, many) => `${n.toLocaleString('en')} ${n === 1 ? one : many}`;
const date = at => new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
const GROUPS = { mate: 'Checkmates', crown: 'Strange promotions', nerve: 'Nerve', life: 'A life in chess' };

let accounts = {}, states = {}, all = null, art, sound = true;

function el(tag, text, cls, ...kids) {
  const e = document.createElement(tag);
  if (text != null) e.textContent = text;
  if (cls) e.className = cls;
  e.append(...kids);
  return e;
}

// ---- how rare ----

const MEASURED = new Set(TROPHIES.filter(t => t.group !== 'life' && !t.id.startsWith('streak')).map(t => t.id));
const GAMES = (SAMPLE / 2).toLocaleString('en'); // every game was looked at from both sides
const rate = id => MEASURED.has(id) ? (FOUND[id] || 0) / SAMPLE : null;
const round = n => { const k = 10 ** Math.max(0, Math.floor(Math.log10(n)) - 1); return Math.round(n / k) * k; };
function rareText(id) {
  const r = rate(id);
  if (r === null) return '';
  // A handful of sightings gives no reliable figure.
  if (FOUND[id] >= 5) return `About 1 in ${round(1 / r).toLocaleString('en')} games.`;
  return FOUND[id] ? `Seen ${FOUND[id] === 1 ? 'once' : `${FOUND[id]} times`} in ${GAMES} games.` : `Not seen once in ${GAMES} games.`;
}
// Trophies about a whole career sit in the middle of the order.
const order = id => rate(id) ?? { climb1000: 1 / 9000, streak20: 1 / 9000, games10k: 1 / 2000, years5: 1 / 1500, fullset: 1 / 6000 }[id] ?? 1 / 500;
const tier = id => { const r = order(id); return r < 1 / 3500 ? 3 : r < 1 / 1000 ? 2 : r < 1 / 400 ? 1 : 0; };
const paperOf = id => tier(id) === 3 ? PAPER.legend : PAPER[byId[id].group];

const EXTRA = {
  photo: g => `${g.left} seconds left on your clock.`,
  giant200: g => `${g.rating} against ${g.theirs}.`, giant400: g => `${g.rating} against ${g.theirs}.`,
};
function info(id, g, shared) {
  const t = byId[id], facts = [], rare = rareText(id), n = all?.won[id]?.n;
  if (rare) facts.push(rare);
  if (g) {
    if (EXTRA[id]) facts.push(EXTRA[id](g));
    // Other people's names stay out of pictures made for sharing.
    facts.push(shared || t.group === 'life' ? `${date(g.at)}.` : `${date(g.at)}, against ${g.against}.`);
    if (n > 1) facts.push(`You have done it ${n.toLocaleString('en')} times.`);
  }
  return { name: t.name, how: t.how, facts, sign: shared ? 'Trophy Room' : '' };
}

// One game can win several trophies; each trophy shows a game of its own where there is one.
let faces = {};
function castFaces() {
  const used = new Set();
  faces = {};
  for (const id of rarest(Object.keys(all.won).filter(id => byId[id]))) {
    const games = all.won[id].games;
    faces[id] = games.findLast(g => !used.has(g.id)) || games.at(-1);
    used.add(faces[id].id);
  }
}

// ---- the show ----

let audio, playing = null, frame = 0;

function draw(canvas, t, p) {
  const k = Math.min(devicePixelRatio || 1, 2), W = canvas.clientWidth, H = canvas.clientHeight;
  if (canvas.width !== Math.round(W * k) || canvas.height !== Math.round(H * k)) { canvas.width = Math.round(W * k); canvas.height = Math.round(H * k); }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(k, 0, 0, k, 0, 0);
  drawPoster(ctx, W, H, art, p.story, t, p.paper, p.info);
}

function perform(id, g) {
  cancelAnimationFrame(frame);
  playing?.sound?.stop();
  const p = playing = { id, g, story: story(id, g), paper: paperOf(id), info: info(id, g), t0: performance.now() };
  $('show').classList.toggle('dark', p.paper === PAPER.legend);
  $('bottom').classList.remove('on');
  $('open').hidden = !g?.id.startsWith('https://');
  if (!$('open').hidden) $('open').href = g.id;
  if (sound && !calm) { audio ??= new AudioContext(); audio.resume(); p.sound = player(audio); p.sound.cues(cues(p.story), tier(id)); }
  const tick = now => {
    if (playing !== p) return;
    const t = calm ? p.story.length : (now - p.t0) / 1000;
    draw($('stage'), t, p);
    if (t > p.story.hit + .8) $('bottom').classList.add('on');
    if (!calm) frame = requestAnimationFrame(tick);
  };
  tick(performance.now());
}

let queue = [];
function present(list) { // [id, game index from the end]
  queue = list.slice(1);
  const id = list[0], games = all.won[id].games;
  const pick = $('which');
  pick.replaceChildren();
  if (games.length > 1) {
    const s = el('select');
    s.setAttribute('aria-label', 'Which time');
    games.toReversed().forEach((g, i) => s.append(new Option(i === games.length - 1 ? `The first time, ${date(g.at)}` : date(g.at), i)));
    s.value = games.length - 1 - games.indexOf(faces[id]);
    s.addEventListener('change', () => perform(id, games.at(-1 - s.value)));
    pick.append(s);
  }
  $('next').textContent = queue.length ? 'Next' : 'To my trophy room';
  if (!$('show').open) $('show').showModal();
  perform(id, faces[id]);
  $('next').focus({ preventScroll: true });
}
function endShow() { if ($('show').open) $('show').close(); }
$('show').addEventListener('close', () => { playing?.sound?.stop(); playing = null; cancelAnimationFrame(frame); if (location.hash) history.replaceState(null, '', location.pathname); });
$('next').addEventListener('click', () => queue.length ? present(queue) : endShow());
$('close').addEventListener('click', endShow);
$('again').addEventListener('click', () => perform(playing.id, playing.g));
$('sound').addEventListener('click', () => {
  sound = !sound;
  store.set({ sound });
  if (!sound) playing?.sound?.stop();
  soundLabel();
});
const soundLabel = () => { $('sound').textContent = sound ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', sound); };

const file = id => `trophy-${byId[id].name.toLowerCase().replace(/\W+/g, '-')}`;
$('picture').addEventListener('click', async () => {
  const c = Object.assign(document.createElement('canvas'), { width: 1080, height: 1350 }), p = playing;
  drawPoster(c.getContext('2d'), 1080, 1350, art, p.story, p.story.hit + 2.7, p.paper, info(p.id, p.g, true));
  save(await new Promise(r => c.toBlob(r, 'image/png')), `${file(p.id)}.png`);
});

$('clip').addEventListener('click', async () => {
  const p = playing, b = $('clip'), c = Object.assign(document.createElement('canvas'), { width: 1080, height: 1920 }), x = c.getContext('2d');
  const type = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t));
  b.disabled = true;
  playing.sound?.stop();
  audio ??= new AudioContext();
  await audio.resume();
  const to = audio.createMediaStreamDestination(), facts = info(p.id, p.g, true), chunks = [];
  drawPoster(x, 1080, 1920, art, p.story, 0, p.paper, facts);
  const rec = new MediaRecorder(new MediaStream([...c.captureStream(30).getVideoTracks(), ...to.stream.getAudioTracks()]), { mimeType: type, videoBitsPerSecond: 8e6 });
  rec.ondataavailable = e => chunks.push(e.data);
  const stopped = new Promise(r => { rec.onstop = r; });
  rec.start();
  player(audio, to).cues(cues(p.story), tier(p.id));
  const t0 = performance.now();
  // A timer keeps going when the page is in the background; frames on screen would not.
  await new Promise(r => { const timer = setInterval(() => {
    const t = (performance.now() - t0) / 1000;
    drawPoster(x, 1080, 1920, art, p.story, Math.min(t, p.story.length), p.paper, facts);
    b.textContent = `Making the clip, ${Math.max(0, Math.ceil(p.story.length - t))}`;
    if (t >= p.story.length) { clearInterval(timer); r(); }
  }, 33); });
  rec.stop();
  await stopped;
  save(new Blob(chunks, { type: type.split(';')[0] }), `${file(p.id)}.${type.includes('mp4') ? 'mp4' : 'webm'}`);
  b.disabled = false;
  b.textContent = 'Save clip';
});

// ---- the room ----

const rarest = ids => ids.sort((a, b) => order(a) - order(b));

// Of the missing ones that can happen in any game, the likeliest to come next.
const nextUp = () => TROPHIES.filter(t => !all.won[t.id] && rate(t.id)).sort((a, b) => rate(b.id) - rate(a.id))[0];

function thumb(canvas, id, g) {
  const W = 330, H = 280, ctx = canvas.getContext('2d'), s = story(id, g), p = paperOf(id);
  canvas.width = W; canvas.height = H;
  if (g && s.plies.length) s.near = Math.max(s.near, .85); else s.near = .15;
  drawWall(ctx, W, H, p, 0, [W / 2, H * .6]);
  drawStage(ctx, art, s, s.length + 3, p, [0, -H * .04, W, H * 1.1], { still: true });
}

function renderRoom() {
  castFaces();
  for (const s of ['start', 'reading']) $(s).hidden = true;
  $('room').hidden = false;
  const have = Object.keys(all.won).filter(id => byId[id]), hunt = nextUp();
  $('score').textContent = `${have.length} of ${TROPHIES.length} trophies`;
  $('life').textContent = `${count(all.games, 'game', 'games')} since ${new Date(all.first).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}, ${count(all.wins, 'win', 'wins')}, ${all.bestRun} in a row at best.`;
  $('hunt').hidden = !hunt;
  if (hunt) $('hunt').textContent = `Hunt next: ${hunt.name}`;
  $('replay').hidden = !have.length;
  $('basis').textContent = `Rarity was counted on ${GAMES} public chess.com games of 408 random players, for both sides, and your own games are not part of it.`;
  $('cases').replaceChildren();
  const later = [];
  for (const group in GROUPS) {
    const list = TROPHIES.filter(t => t.group === group), shelf = el('div', null, 'shelf'), wanted = el('div', null, 'shelf wanted');
    const mine = rarest(list.filter(t => all.won[t.id]).map(t => t.id)), missing = list.filter(t => !all.won[t.id]).sort((a, b) => order(b.id) - order(a.id));
    for (const id of mine) {
      const { n } = all.won[id], b = el('button', null, 'case'), c = el('canvas'), p = paperOf(id);
      b.style.background = p === PAPER.legend || p === PAPER.nerve ? p.wall : p.dark;
      b.style.color = p.ink;
      b.dataset.id = id;
      b.append(c, el('div', null, '', el('b', byId[id].name), el('span', byId[id].how)));
      if (n > 1) b.append(el('em', `×${n.toLocaleString('en')}`));
      b.addEventListener('click', () => present([id]));
      later.push(() => thumb(c, id, faces[id]));
      shelf.append(b);
    }
    for (const t of missing) {
      const d = el('div', null, `case miss${t === hunt ? ' want' : ''}`, el('div', null, '', el('b', t.name), el('span', t.how), el('span', rareText(t.id), 'rare')));
      d.dataset.id = t.id;
      wanted.append(d);
    }
    $('cases').append(el('h2', `${GROUPS[group]}, ${mine.length} of ${list.length}`));
    if (mine.length) $('cases').append(shelf);
    if (missing.length) $('cases').append(wanted);
  }
  // A few at a time, so that the page answers at once.
  const work = () => { for (const f of later.splice(0, 3)) f(); if (later.length) setTimeout(work); };
  work();
}

$('replay').addEventListener('click', () => present(rarest(Object.keys(all.won).filter(id => byId[id])).slice(0, 5).reverse()));
$('hunt').addEventListener('click', () => document.querySelector('.want')?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'center' }));
$('accounts').addEventListener('click', () => welcome());

// ---- reading the games ----

const list = () => ['chesscom', 'lichess'].filter(s => accounts[s]).map(site => ({ site, name: accounts[site] }));
const mineOnly = () => merge(list().map(a => states[`${a.site}:${a.name.toLowerCase()}`]).filter(Boolean));

function read(quiet) {
  return new Promise((done, fail) => {
    const w = new Worker('worker.js'), before = new Set(Object.keys(all?.won || {})), found = [];
    const total = {};
    w.onmessage = async ({ data: m }) => {
      if (m.type === 'wait') $(quiet ? 'note' : 'count').textContent = 'The server asked us to slow down. Going on in one minute.';
      if (m.state) { states[m.key] = m.state; await store.set({ states }); }
      if (m.type === 'read') {
        total[m.site] = m.games;
        for (const id of m.fresh) if (!before.has(id) && !found.includes(id)) {
          found.push(id);
          if (!quiet) { const li = el('li', byId[id].name), p = paperOf(id); li.style.background = p === PAPER.legend ? p.ink : p.wall; li.style.color = p === PAPER.legend ? '#17181d' : p.ink; $('drops').append(li); }
        }
        if (!quiet) {
          if (m.at) $('year').textContent = new Date(m.at).getFullYear();
          $('count').textContent = `${count(Object.values(total).reduce((a, b) => a + b, 0), 'game', 'games')} read, ${count(found.length, 'trophy', 'trophies')} found`;
          if (m.part !== null) $('bar').firstChild.style.width = `${m.part * 100}%`;
        }
      }
      if (m.type === 'error') { w.terminate(); fail(new Error(m.text)); }
      if (m.type === 'done') { w.terminate(); await store.set({ states, readAt: Date.now() }); done(found); }
    };
    w.onerror = e => { w.terminate(); fail(new Error(e.message)); };
    w.postMessage({ accounts: list(), states });
  });
}

const EXAMPLE = { moves: 'd4 Nf6 c4 e6 Nf3 Bb4+ Bd2 Qe7 a3 Bxd2+ Qxd2 b6 Nc3 Bb7 e3 O-O Be2 d5 O-O c5 cxd5 exd5 Rfd1 Rd8 Rac1 Nbd7 dxc5 Nxc5 Qc2 Rac8 Nd4 Nce4 Qb3 g6 Bb5 Nxf2 Kxf2 Ng4+ Kg1 Qxe3+ Kh1 Nf2+ Kg1 Nh3+ Kh1 Qg1+ Rxg1 Nf2#', color: 'b' };

function welcome(problem = '') {
  $('room').hidden = $('reading').hidden = true;
  $('start').hidden = false;
  $('problem').textContent = problem;
  $('chesscom').value = accounts.chesscom || ''; $('lichess').value = accounts.lichess || '';
  const s = story('smothered', EXAMPLE), t0 = performance.now(), c = $('hero');
  const tick = now => {
    if ($('start').hidden) return;
    const k = Math.min(devicePixelRatio || 1, 2), W = c.clientWidth, H = c.clientHeight, ctx = c.getContext('2d'), t = calm ? s.length : (now - t0) / 1000 % (s.length + 3);
    c.width = W * k; c.height = H * k; ctx.scale(k, k);
    const box = W > 820 ? [W * .4, 0, W * .62, H] : [0, 0, W, H * .5];
    drawWall(ctx, W, H, PAPER.mate, calm ? 0 : now / 1000, [box[0] + box[2] / 2, box[3] * .55]);
    drawStage(ctx, art, s, t, PAPER.mate, box);
    if (!calm) requestAnimationFrame(tick);
  };
  tick(performance.now());
}

$('form').addEventListener('submit', async e => {
  e.preventDefault();
  const next = { ...accounts, chesscom: $('chesscom').value.trim(), lichess: $('lichess').value.trim() };
  if (!next.chesscom && !next.lichess) { $('problem').textContent = 'Type at least one username.'; return; }
  accounts = next;
  all = null;
  $('start').hidden = true; $('reading').hidden = false;
  $('year').textContent = ''; $('drops').replaceChildren(); $('count').textContent = 'Looking for your first game.'; $('bar').firstChild.style.width = 0;
  try {
    const found = await read(false);
    all = mineOnly();
    if (!all.games) throw new Error('That account has no finished games of standard chess.');
    await store.set({ accounts });
    // Going back to accounts that were read before finds nothing new: open the room.
    const top = rarest([...found]).slice(0, 5).reverse();
    if (top.length) {
      $('count').textContent = `${count(all.games, 'game', 'games')} read. ${count(Object.keys(all.won).length, 'trophy', 'trophies')} found. ${top.length > 1 ? 'Your rarest are next.' : ''}`;
      await new Promise(r => setTimeout(r, 2600));
    }
    renderRoom();
    if (top.length) present(top);
  } catch (err) { welcome(err.message); }
});

async function refresh() {
  $('note').textContent = 'Looking for new games.';
  try {
    const before = all.games, found = await read(true);
    all = mineOnly();
    renderRoom();
    const n = all.games - before;
    $('note').textContent = n ? `${count(n, 'new game', 'new games')} read.${found.length ? '' : ' No new trophy this time.'}` : '';
    if (found.length && !$('show').open) present(rarest(found).reverse());
  } catch (e) { $('note').textContent = `New games could not be read. ${e.message}`; }
}

(async () => {
  const [d] = await Promise.all([store.get(['accounts', 'states', 'sound', 'readAt']), loadPieces().then(a => { art = a; }), document.fonts.load('600 40px Plex'), document.fonts.load('400 20px Plex')]);
  accounts = d.accounts || {}; states = d.states || {}; sound = d.sound !== false;
  soundLabel();
  all = mineOnly();
  if (!all.games) return welcome();
  renderRoom();
  await refresh();
  const { showTrophy } = await store.get('showTrophy'); // from the note after a game
  await store.remove('showTrophy');
  if (all.won[showTrophy] && !$('show').open) present([showTrophy]);
})();
