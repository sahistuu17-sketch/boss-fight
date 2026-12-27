import { get } from './games.js';

// While a live game is on, on either site, this extension is shut. Says why, or nothing when it may open.
const LIVE_TAB = /^https:\/\/www\.chess\.com\/(?:[a-z]{2}(?:-[A-Z]{2})?\/)?(?:game\/(?!daily)|play\b|live\b)/;

// chess.com does not say through its public data whether someone is in a live game,
// and a finished game keeps its address, so an open game page counts as a game.
async function liveChesscomTab() {
  if (!globalThis.chrome?.tabs?.query) return false;
  return (await chrome.tabs.query({ url: 'https://www.chess.com/*' })).some(t => LIVE_TAB.test(t.url || ''));
}

export async function liveGame({ lichess = [], chesscom = [] }) {
  if (await liveChesscomTab()) return 'A chess.com game page is open. There is no way to tell whether that game is over, so everything here stays shut until you close that page.';
  for (const user of new Set(lichess.filter(Boolean).map(u => u.toLowerCase()))) {
    const r = await get(`https://lichess.org/api/games/user/${encodeURIComponent(user)}?ongoing=true&finished=false&max=100`, { headers: { Accept: 'application/x-ndjson' } });
    if (r.status === 404) throw new Error(`There is no Lichess player called ${user}.`);
    if (!r.ok) throw new Error('Could not check whether you have a Lichess game in progress.');
    if ((await r.text()).split('\n').filter(Boolean).some(line => JSON.parse(line).speed !== 'correspondence')) return 'You have a live game on Lichess. Everything here opens again when it ends.';
  }
  return '';
}
