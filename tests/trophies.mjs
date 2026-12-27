import assert from 'node:assert'; import { Chess } from 'chess.js'; import { inGame, add, emptyState, merge, TROPHIES } from '../src/trophies.js'; import { chesscomGame, lichessGame } from '../src/history.js';
import { gameAddress } from '../src/address.js';
for (const a of ['abcdEFG1', 'lichess.org/abcdEFG1', 'https://lichess.org/abcdEFG1/black', 'https://lichess.org/game/abcdEFG1/black#83', 'https://lichess.org/game/abcdEFG1xyz9', 'https://lichess.org/game/abcdEFG1?x=1']) assert.equal(gameAddress(a)?.id, 'abcdEFG1', a);
assert.equal(gameAddress('https://lichess.org/game/abcdEFG1/black#83').color, 'black');
for (const a of ['https://lichess.org/', 'https://lichess.org/study/abcdEFG1', 'https://lichess.org/game/export/abcdEFG1', 'https://lichess.org/@/somebody', 'https://www.chess.com/game/abcdEFG1']) assert.equal(gameAddress(a), null, a);
const G = (moves, o = {}) => { moves = moves.split(' '); return { id: 'x', at: Date.now(), speed: 'blitz', color: moves.length % 2 ? 'w' : 'b', score: 1, end: 'mate', against: 'y', rating: 1500, theirs: 1500, left: 50, moves, ...o }; };
const has = (m, id, o) => { const r = inGame(G(m, o), Chess); assert.ok(r.includes(id), id + ' missing, got ' + r); return r; };
const not = (m, id, o) => assert.ok(!inGame(G(m, o), Chess).includes(id), id);
const real = { // two real games
  smother: 'd4 Nf6 c4 e6 Nf3 Bb4+ Bd2 Qe7 a3 Bxd2+ Qxd2 b6 Nc3 Bb7 e3 O-O Be2 d5 O-O c5 cxd5 exd5 Rfd1 Rd8 Rac1 Nbd7 dxc5 Nxc5 Qc2 Rac8 Nd4 Nce4 Qb3 g6 Bb5 Nxf2 Kxf2 Ng4+ Kg1 Qxe3+ Kh1 Nf2+ Kg1 Nh3+ Kh1 Qg1+ Rxg1 Nf2#',
  bishop: 'd4 Nf6 Bg5 e6 e4 h6 Bxf6 Qxf6' };
let r = has(real.smother, 'smothered'); assert.ok(r.includes('queensac')); not(real.smother, 'pawnmate');
has('e4 e5 Bc4 Nc6 Qh5 Nf6 Qxf7#', 'blink'); has('e4 e5 Bc4 Nc6 Qh5 Nf6 Qxf7#', 'short'); has('f3 e5 g4 Qh4#', 'blink');
assert.deepEqual(inGame(G('e4 e5 Bc4 Nc6 Qh5 Nf6 Qxf7#', { color: 'b', score: 0 }), Chess), []);
// a known miniature that ends with a legal en passant mate: Gundersen - Faul 1928
has('e4 e6 d4 d5 e5 c5 c3 cxd4 cxd4 Bb4+ Nc3 Nc6 Nf3 Nge7 Bd3 O-O Bxh7+ Kxh7 Ng5+ Kg6 h4 Nxd4 Qg4 f5 h5+ Kh6 Nxe6+ g5 hxg6#', 'epmate');
// Morphy-like king hunt: Edward Lasker - Thomas 1912 ends with a king move
r = has('d4 e6 Nf3 f5 Nc3 Nf6 Bg5 Be7 Bxf6 Bxf6 e4 fxe4 Nxe4 b6 Ne5 O-O Bd3 Bb7 Qh5 Qe7 Qxh7+ Kxh7 Nxf6+ Kh6 Neg4+ Kg5 h4+ Kf4 g3+ Kf3 Be2+ Kg2 Rh2+ Kg1 Kd2#', 'kingmate'); assert.ok(r.includes('kinghunt'));
has('d4 e6 Nf3 f5 Nc3 Nf6 Bg5 Be7 Bxf6 Bxf6 e4 fxe4 Nxe4 b6 Ne5 O-O Bd3 Bb7 Qh5 Qe7 Qxh7+ Kxh7 Nxf6+ Kh6 Neg4+ Kg5 h4+ Kf4 g3+ Kf3 Be2+ Kg2 Rh2+ Kg1 O-O-O#', 'castlemate');
// a real game, 2023: mate with the king on d4
has('e4 e5', 'giant400', { rating: 1000, theirs: 1450, moves: 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O'.split(' ') }); not('e4 e5 Nf3', 'giant200', { rating: 1000, theirs: 1450 });
has('e4 e5 Nf3', 'photo', { left: .4 }); not('e4 e5 Nf3', 'photo', { left: null });
assert.deepEqual(inGame(G('e4 e5', { color: 'w', score: .5, end: 'stalemate' }), Chess), ['houdini']); assert.deepEqual(inGame(G('e4 e5', { color: 'b', score: .5, end: 'stalemate' }), Chess), []);
const s = emptyState(); let got = []; for (let i = 0; i < 1000; i++) got.push(...add(s, G('e4 e5 Nf3', { at: 1.6e12 + i * 36e5 * 12, end: 'resign', score: i % 30 < 20 ? 1 : 0, rating: 1000 + i }), Chess));
assert.deepEqual(new Set(got), new Set(['streak10', 'streak20', 'climb500', 'games1k', ...(got.includes('night') ? ['night'] : [])])); assert.equal(s.won.streak20.n, 33); assert.equal(s.won.streak20.games.length, 12); assert.equal(s.won.streak20.games[0].at, 1.6e12 + 19 * 432e5);
const m = merge([s, s]); assert.equal(m.won.streak20.n, 66); assert.equal(m.games, 2000);
const cc = chesscomGame({ rules: 'chess', url: 'u', end_time: 5, time_class: 'blitz', pgn: '[A "b"]\n\n1. e4 {[%clk 0:02:59]} 1... e5 {[%clk 0:00:00.4]} 0-1', white: { username: 'A', rating: 1, result: 'timeout' }, black: { username: 'Player', rating: 2, result: 'win' } }, 'player'); assert.equal(cc.left, .4); assert.equal(cc.end, 'time'); assert.equal(cc.score, 1);
const li = lichessGame({ id: 'abc', variant: 'standard', status: 'stalemate', speed: 'blitz', createdAt: 1, lastMoveAt: 9, players: { white: { user: { id: 'v', name: 'V' }, rating: 5 }, black: { user: { id: 'k', name: 'K' }, rating: 6 } }, moves: 'e4 e5', clocks: [100, 90] }, 'v'); assert.equal(li.score, .5); assert.equal(li.left, 1); assert.equal(li.end, 'stalemate');
assert.equal(new Set(TROPHIES.map(t => t.id)).size, TROPHIES.length); console.log('trophies ok', TROPHIES.length);
