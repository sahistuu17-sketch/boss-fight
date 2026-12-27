// Reads every finished game of a player, oldest first, in the shape that trophies.js wants.
import { get, parsePgn } from './games.js';

const DRAWS = ['agreed', 'repetition', 'stalemate', 'insufficient', '50move', 'timevsinsufficient'];
const END = { checkmated: 'mate', timeout: 'time', resigned: 'resign', stalemate: 'stalemate', mate: 'mate', outoftime: 'time', resign: 'resign' };

export function chesscomGame(g, user) {
  if (g.rules !== 'chess' || !g.pgn || /\[SetUp "1"/.test(g.pgn)) return null;
  const color = g.white.username.toLowerCase() === user ? 'w' : g.black.username.toLowerCase() === user ? 'b' : null;
  if (!color) return null;
  const [me, foe] = color === 'w' ? [g.white, g.black] : [g.black, g.white];
  const { moves, after } = parsePgn(g.pgn);
  if (!moves.length) return null;
  const last = moves.length - 1, mine = (last % 2 === 0) === (color === 'w') ? last : last - 1;
  return {
    id: g.url, at: g.end_time * 1000, speed: g.time_class, color, moves,
    score: me.result === 'win' ? 1 : DRAWS.includes(me.result) ? 0.5 : 0, end: END[me.result === 'win' ? foe.result : me.result] || 'other',
    against: foe.username, rating: me.rating, theirs: foe.rating, left: g.time_class === 'daily' ? null : after[mine] ?? null,
  };
}

export function lichessGame(g, user) {
  if (g.variant !== 'standard' || !g.moves || ['created', 'started', 'aborted', 'noStart'].includes(g.status)) return null;
  const { white, black } = g.players, color = white.user?.id === user ? 'w' : black.user?.id === user ? 'b' : null;
  if (!color) return null;
  const [me, foe] = color === 'w' ? [white, black] : [black, white], moves = g.moves.split(' ');
  const last = moves.length - 1, mine = (last % 2 === 0) === (color === 'w') ? last : last - 1, left = g.clocks?.[mine];
  return {
    id: `https://lichess.org/${g.id}`, at: g.lastMoveAt || g.createdAt, speed: g.speed === 'correspondence' ? 'daily' : g.speed, color, moves,
    score: !g.winner ? 0.5 : (g.winner === 'white') === (color === 'w') ? 1 : 0, end: END[g.status] || 'other',
    against: foe.user?.name || 'an anonymous player', rating: me.rating, theirs: foe.rating, left: left === undefined ? null : left / 100,
  };
}

// Calls `take(games)` for each batch; stops when it returns false.
export async function chesscomHistory(name, since, take, wait) {
  const user = name.toLowerCase();
  const r = await get(`https://api.chess.com/pub/player/${encodeURIComponent(user)}/games/archives`, {}, wait);
  if (r.status === 404) throw new Error(`There is no chess.com player called ${name}.`);
  if (!r.ok) throw new Error(`Chess.com answered with error ${r.status}.`);
  const from = new Date(since), months = (await r.json()).archives.filter(u => {
    const [y, m] = u.split('/').slice(-2).map(Number);
    return u.startsWith('https://api.chess.com/') && (!since || y * 12 + m >= from.getUTCFullYear() * 12 + from.getUTCMonth() + 1);
  });
  for (const [i, url] of months.entries()) {
    const m = await get(url, {}, wait);
    if (!m.ok) throw new Error(`Chess.com answered with error ${m.status}.`);
    const games = (await m.json()).games.map(g => chesscomGame(g, user)).filter(g => g && g.at > since).sort((a, b) => a.at - b.at);
    if (await take(games, (i + 1) / months.length) === false) return;
  }
}

export async function lichessHistory(name, since, take, wait) {
  const user = name.toLowerCase();
  const who = await get(`https://lichess.org/api/user/${encodeURIComponent(user)}`, {}, wait);
  if (who.status === 404) throw new Error(`There is no Lichess player called ${name}.`);
  if (!who.ok) throw new Error(`Lichess answered with error ${who.status}.`);
  const total = (await who.json()).count?.all || 0;
  // `since` is about the start of a game, so a day is read again and known games are skipped.
  const r = await get(`https://lichess.org/api/games/user/${encodeURIComponent(user)}?sort=dateAsc&clocks=true&finished=true&perfType=ultraBullet,bullet,blitz,rapid,classical,correspondence${since ? `&since=${since - 864e5}` : ''}`,
    { headers: { Accept: 'application/x-ndjson' } }, wait);
  if (!r.ok) throw new Error(`Lichess answered with error ${r.status}.`);
  const reader = r.body.pipeThrough(new TextDecoderStream()).getReader();
  let text = '', batch = [], read = 0;
  const flush = () => {
    const games = batch.filter(g => g && g.at > since).sort((a, b) => a.at - b.at);
    batch = [];
    return take(games, since || !total ? null : Math.min(1, read / total));
  };
  for (;;) {
    const { done, value } = await reader.read();
    text += value || '';
    const lines = text.split('\n');
    text = done ? '' : lines.pop();
    for (const l of lines) if (l) { read++; batch.push(lichessGame(JSON.parse(l), user)); }
    if (batch.length >= 200 || done) if (await flush() === false) { reader.cancel(); return; }
    if (done) return;
  }
}
