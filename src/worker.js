// Reads the games and looks for trophies away from the page, so that the pictures stay smooth.
import { Chess } from 'chess.js';
import { add, emptyState } from './trophies.js';
import { chesscomHistory, lichessHistory } from './history.js';

const READ = { chesscom: chesscomHistory, lichess: lichessHistory };

onmessage = async ({ data: { accounts, states } }) => {
  try {
    for (const { site, name } of accounts) {
      const key = `${site}:${name.toLowerCase()}`, state = states[key] || emptyState();
      let saved = Date.now();
      await READ[site](name, state.lastAt, (games, part) => {
        const fresh = [];
        for (const g of games) for (const id of add(state, g, Chess)) fresh.push(id);
        // Kept now and then, so that a closed page does not mean starting again.
        const keep = Date.now() - saved > 5000;
        if (keep) saved = Date.now();
        postMessage({ type: 'read', site, part, at: games.at(-1)?.at || 0, games: state.games, fresh, new: games.length, ...(keep && { key, state }) });
      }, () => postMessage({ type: 'wait' }));
      postMessage({ type: 'account', key, state });
    }
    postMessage({ type: 'done' });
  } catch (e) { postMessage({ type: 'error', text: e.message }); }
};
