const sleep = ms => new Promise(r => setTimeout(r, ms));

// One request at a time per site; after a 429 wait a full minute, as Lichess asks.
export async function get(url, opts, onWait) {
  for (let i = 0; i < 3; i++) {
    const r = await fetch(url, { credentials: 'omit', ...opts });
    if (r.status !== 429) return r;
    onWait?.();
    await sleep(61000);
  }
  throw new Error(`${new URL(url).hostname} is limiting requests. Try again in a few minutes.`);
}

// The moves of a chess.com game and the seconds left after each.
export function parsePgn(pgn) {
  const body = pgn.slice(pgn.lastIndexOf(']\n') + 2);
  const moves = [], after = [];
  for (const [, clk, san] of body.matchAll(/\[%clk ([\d:.]+)\]|(?:^|\s)(?:\d+\.+\s*)?([KQRBNa-hO][^\s{}]*)/g)) {
    if (san) moves.push(san);
    else after[moves.length - 1] = clk.split(':').reduce((s, x) => s * 60 + +x, 0);
  }
  return { moves, after };
}
