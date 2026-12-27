// What a finished game can be remembered for. Nothing here looks at a game that is still being played.
// A game: { id, at, speed, color, score, end, against, rating, theirs, left, moves: [san] }
//   end = 'mate' | 'time' | 'resign' | 'stalemate' | 'other'; left = own seconds at the end, or null.

// `rare` marks trophies whose frequency was measured on other people's games (rarity.js).
export const TROPHIES = [
  // Checkmates
  ['epmate', 'mate', 'The Holy Grail', 'Give checkmate by capturing en passant.'],
  ['castlemate', 'mate', 'Castle and Goodbye', 'Give checkmate by castling.'],
  ['kingmate', 'mate', 'The King Did It', 'Step aside with your king and discover checkmate.'],
  ['bnmate', 'mate', 'Hardest Homework', 'Checkmate a lone king with only a bishop and a knight.'],
  ['bbmate', 'mate', 'Two Bishops, No Queen', 'Checkmate a lone king with only your two bishops.'],
  ['smothered', 'mate', 'Smothered', 'Checkmate with a knight while the king is boxed in by its own pieces.'],
  ['blink', 'mate', 'Blink', 'Give checkmate within four moves.'],
  ['doublemate', 'mate', 'Nowhere to Hide', 'Give checkmate with a double check.'],
  ['queensac', 'mate', 'Who Needs a Queen', 'Give up your queen and checkmate within five moves.'],
  ['outnumbered', 'mate', 'Outnumbered', 'Checkmate while at least a rook behind.'],
  ['kinghunt', 'mate', 'Long Walk Home', 'Drag the enemy king into your half and checkmate it there.'],
  ['center', 'mate', 'Dead Center', 'Checkmate a king standing on one of the four central squares.'],
  ['pawnmate', 'mate', 'Smallest Executioner', 'Give checkmate with a pawn.'],
  ['backrank', 'mate', 'Back Door', 'Checkmate a king trapped behind its own pawns.'],
  ['short', 'mate', 'Short Story', 'Give checkmate within ten moves.'],
  // Promotions
  ['bishopmate', 'crown', 'The Bishop Incident', 'Promote to a bishop with checkmate.'],
  ['knightmate', 'crown', 'Horse With a Crown', 'Promote to a knight with checkmate.'],
  ['rookmate', 'crown', 'Modest Taste', 'Promote to a rook with checkmate.'],
  ['bishoppromo', 'crown', 'Odd Choice', 'Promote to a bishop and win.'],
  ['knightpromo', 'crown', 'Giddy Up', 'Promote to a knight and win.'],
  ['rookpromo', 'crown', 'Just a Rook, Thanks', 'Promote to a rook and win.'],
  ['factory', 'crown', 'Queen Factory', 'Promote three pawns in one game.'],
  // Nerve
  ['giant400', 'nerve', 'Giant Slayer', 'Beat someone rated 400 points above you.'],
  ['giant200', 'nerve', 'Upset', 'Beat someone rated 200 points above you.'],
  ['photo', 'nerve', 'Photo Finish', 'Win with less than one second on your clock.'],
  ['houdini', 'nerve', 'Houdini', 'Escape with a draw because you are stalemated.'],
  ['epic', 'nerve', 'Epic', 'Win a game of 150 moves.'],
  ['hundred', 'nerve', 'Hundred Moves Later', 'Win a game of 100 moves.'],
  ['streak20', 'nerve', 'Untouchable', 'Win 20 games in a row.'],
  ['streak10', 'nerve', 'On Fire', 'Win 10 games in a row.'],
  // A life in chess
  ['fullset', 'life', 'The Full Set', 'Give checkmate with every kind of piece, king included.'],
  ['climb1000', 'life', 'Different Person', 'Climb 1,000 rating points in one time control.'],
  ['climb500', 'life', 'Climber', 'Climb 500 rating points in one time control.'],
  ['games10k', 'life', 'Ten Thousand', 'Finish 10,000 games.'],
  ['games1k', 'life', 'One Thousand', 'Finish 1,000 games.'],
  ['years5', 'life', 'Five Years In', 'Play your latest game five years after your first.'],
  ['day50', 'life', 'Just One More', 'Finish 50 games in one day.'],
  ['night', 'life', 'Night Shift', 'Win a game between three and five in the morning.'],
].map(([id, group, name, how]) => ({ id, group, name, how }));

const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const around = sq => {
  const out = [];
  for (let f = -1; f < 2; f++) for (let r = -1; r < 2; r++) {
    const file = sq.charCodeAt(0) + f, rank = +sq[1] + r;
    if ((f || r) && file > 96 && file < 105 && rank > 0 && rank < 9) out.push(String.fromCharCode(file) + rank);
  }
  return out;
};

// Checkmates need the board; about one game in ten ends that way.
function mates(g, Chess) {
  const c = new Chess(), took = [];
  let last;
  g.moves.forEach((san, i) => { last = c.move(san); if (last.captured === 'q') took.push({ i, by: last.color }); });
  if (!c.isCheckmate() || last.color !== g.color) return [];
  const out = [], foe = g.color === 'w' ? 'b' : 'w', mine = [], theirs = [];
  let king;
  for (const row of c.board()) for (const p of row) if (p) {
    (p.color === g.color ? mine : theirs).push(p.type);
    if (p.color === foe && p.type === 'k') king = p.square;
  }
  const own = sq => c.get(sq)?.color === foe, forward = foe === 'b' ? -1 : 1, home = foe === 'b' ? '8' : '1', end = g.moves.length - 1;
  if (last.isEnPassant()) out.push('epmate');
  if (last.isKingsideCastle() || last.isQueensideCastle()) out.push('castlemate');
  else if (last.piece === 'k') out.push('kingmate');
  if (last.piece === 'p' && !last.promotion) out.push('pawnmate');
  if (last.promotion && last.promotion !== 'q') out.push({ b: 'bishopmate', n: 'knightmate', r: 'rookmate' }[last.promotion]);
  if (last.piece === 'n' && around(king).every(own)) out.push('smothered');
  if (c.attackers(king, g.color).length > 1) out.push('doublemate');
  if (king[1] === home && 'qr'.includes(last.promotion || last.piece) && last.to[1] === home
    && around(king).filter(s => +s[1] === +home + forward).every(s => own(s) && c.get(s).type === 'p')) out.push('backrank');
  if (g.color === 'w' ? king[1] < 5 : king[1] > 4) out.push('kinghunt');
  if (['d4', 'd5', 'e4', 'e5'].includes(king)) out.push('center');
  const set = mine.sort().join('');
  if (theirs.length === 1 && set === 'bkn') out.push('bnmate');
  if (theirs.length === 1 && set === 'bbk') out.push('bbmate');
  const sum = list => list.reduce((s, t) => s + VALUE[t], 0);
  if (sum(theirs) - sum(mine) >= 5) out.push('outnumbered');
  // A queen given up, not traded: theirs was not taken in the moves around it.
  const lost = took.findLast(t => t.by === foe);
  if (lost && end - lost.i <= 9 && !mine.includes('q') && !took.some(t => t.by === g.color && Math.abs(t.i - lost.i) < 3)) out.push('queensac');
  const n = Math.ceil(g.moves.length / 2);
  if (n <= 4) out.push('blink');
  if (n <= 10) out.push('short');
  return out;
}

// Every trophy that this one game earns by itself.
export function inGame(g, Chess) {
  const out = [], own = g.moves.filter((_, i) => (i % 2 === 0) === (g.color === 'w')), n = Math.ceil(g.moves.length / 2);
  if (g.end === 'stalemate' && (g.moves.length % 2 === 0) === (g.color === 'w')) out.push('houdini');
  if (own.filter(s => s.includes('=')).length >= 3) out.push('factory');
  if (g.score !== 1) return out;
  if (g.moves.at(-1)?.endsWith('#')) out.push(...mates(g, Chess));
  for (const [id, mark] of [['knightpromo', '=N'], ['bishoppromo', '=B'], ['rookpromo', '=R']]) if (own.some(s => s.includes(mark))) out.push(id);
  // Games that were never played out do not count as beating anyone.
  if (g.speed !== 'daily' && n >= 5 && g.rating && g.theirs) { if (g.theirs - g.rating >= 200) out.push('giant200'); if (g.theirs - g.rating >= 400) out.push('giant400'); }
  if (g.left !== null && g.left < 1) out.push('photo');
  if (n >= 100) out.push('hundred');
  if (n >= 150) out.push('epic');
  return out;
}

const KEEP = 12;
export const emptyState = () => ({ games: 0, wins: 0, first: 0, lastAt: 0, run: 0, bestRun: 0, set: {}, low: {}, seen: {}, day: '', today: 0, won: {} });

const specimen = g => ({ id: g.id, at: g.at, color: g.color, against: g.against, rating: g.rating, theirs: g.theirs, speed: g.speed, left: g.left, moves: g.moves.join(' ') });

// Adds one game, oldest first, to a player's state. Returns the ids of trophies won for the first time.
export function add(state, g, Chess) {
  const ids = inGame(g, Chess), s = state, when = new Date(g.at);
  s.games++;
  s.first ||= g.at;
  s.lastAt = Math.max(s.lastAt, g.at);
  s.run = g.score === 1 ? s.run + 1 : 0;
  s.bestRun = Math.max(s.bestRun, s.run);
  if (s.run === 10) ids.push('streak10');
  if (s.run === 20) ids.push('streak20');
  if (g.score === 1) {
    s.wins++;
    const last = g.moves.at(-1) || '';
    if (last.endsWith('#')) {
      s.set[last[0] === 'O' ? 'K' : /^[a-h]/.test(last) ? 'P' : last[0]] = 1;
      if (Object.keys(s.set).length === 6 && !s.won.fullset) ids.push('fullset');
    }
    if (when.getHours() >= 3 && when.getHours() < 5) ids.push('night');
  }
  if (g.rating) {
    // The first 20 games of a time control only settle the rating.
    const n = s.seen[g.speed] = (s.seen[g.speed] || 0) + 1;
    if (n > 20) {
      s.low[g.speed] = Math.min(s.low[g.speed] ?? g.rating, g.rating);
      if (g.rating - s.low[g.speed] >= 500 && !s.won.climb500) ids.push('climb500');
      if (g.rating - s.low[g.speed] >= 1000 && !s.won.climb1000) ids.push('climb1000');
    }
  }
  if (s.games === 1000) ids.push('games1k');
  if (s.games === 10000) ids.push('games10k');
  if (g.at - s.first >= 5 * 365.25 * 864e5 && !s.won.years5) ids.push('years5');
  const day = when.toDateString();
  s.today = day === s.day ? s.today + 1 : 1;
  s.day = day;
  if (s.today === 50) ids.push('day50');

  const fresh = [];
  for (const id of ids) {
    const w = s.won[id];
    if (!w) { s.won[id] = { n: 1, games: [specimen(g)] }; fresh.push(id); continue; }
    w.n++;
    // The first one stays, then the most recent.
    if (w.games.length === KEEP) w.games.splice(1, 1);
    w.games.push(specimen(g));
  }
  return fresh;
}

// The trophies of several accounts together.
export function merge(states) {
  const won = {};
  for (const s of states) for (const id in s.won) {
    const a = won[id];
    won[id] = a ? { n: a.n + s.won[id].n, games: [...a.games, ...s.won[id].games].sort((x, y) => x.at - y.at) } : s.won[id];
  }
  const sum = k => states.reduce((n, s) => n + s[k], 0);
  return { won, games: sum('games'), wins: sum('wins'), bestRun: Math.max(0, ...states.map(s => s.bestRun)), first: Math.min(...states.map(s => s.first || Infinity)) };
}
