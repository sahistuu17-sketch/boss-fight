// The last finished games of a player on either site.
import { get } from './games.js';
import { chesscomGame, lichessGame } from './history.js';

const long = g => g && g.moves.length >= 12;
export async function recentLichess(name, max = 24) {
  const user = name.toLowerCase(), r = await get(`https://lichess.org/api/games/user/${encodeURIComponent(user)}?max=${max}&finished=true&clocks=true&perfType=ultraBullet,bullet,blitz,rapid,classical,correspondence`, { headers: { Accept: 'application/x-ndjson' } });
  if (r.status === 404) throw new Error(`There is no Lichess player called ${name}.`);
  if (!r.ok) throw new Error(`Lichess answered with error ${r.status}.`);
  return (await r.text()).split('\n').filter(Boolean).map(l => JSON.parse(l)).map(raw => lichessGame(raw, user)).filter(long);
}
export async function recentChesscom(name, max = 24) {
  const user = name.toLowerCase(), r = await get(`https://api.chess.com/pub/player/${encodeURIComponent(user)}/games/archives`), out = [];
  if (r.status === 404) throw new Error(`There is no chess.com player called ${name}.`);
  if (!r.ok) throw new Error(`Chess.com answered with error ${r.status}.`);
  for (const url of (await r.json()).archives.reverse().slice(0, 6)) {
    if (!url.startsWith('https://api.chess.com/')) continue;
    const m = await get(url); if (!m.ok) throw new Error(`Chess.com answered with error ${m.status}.`);
    out.push(...(await m.json()).games.map(g => chesscomGame(g, user)).filter(long).reverse()); if (out.length >= max) break;
  }
  return out.slice(0, max);
}
// One Lichess game by its address, seen from the side of `names`, or from White's when none of them played it.
export async function lichessById(id, names, color) {
  const r = await get(`https://lichess.org/game/export/${id}?clocks=true`, { headers: { Accept: 'application/json' } });
  if (r.status === 404) throw new Error('There is no such game on Lichess.');
  if (!r.ok) throw new Error(`Lichess answered with error ${r.status}.`);
  const raw = await r.json();
  if (['created', 'started'].includes(raw.status)) throw new Error('That game is not over yet.');
  if (raw.variant !== 'standard') throw new Error('Only standard chess for now.');
  let g = names.map(n => lichessGame(raw, n.toLowerCase())).find(Boolean);
  if (!g) { const side = color || 'white'; raw.players[side].user ??= { name: 'Anonymous' }; raw.players[side].user.id = '*'; g = lichessGame(raw, '*'); }
  if (!long(g)) throw new Error('That game is too short for a fight.');
  return g;
}
