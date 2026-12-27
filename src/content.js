import { liveGame } from './guard.js';
import { Chess } from 'chess.js';
import { TROPHIES, add } from './trophies.js';
import { lichessGame } from './history.js';
import { FOUND, SAMPLE } from './rarity.js';

// Runs only once a game is over. While a game is in progress this script does nothing.
const FINISHED = '.result-wrap, .game__meta .status';
let done = false;

async function afterGame() {
  const id = location.pathname.match(/^\/([a-zA-Z0-9]{8})([a-zA-Z0-9]{4}|\/(white|black))?$/)?.[1];
  if (done || !id || !document.querySelector(FINISHED)) return;
  done = true;
  const { accounts = {}, me, states = {} } = await chrome.storage.local.get(['accounts', 'me', 'states']);
  const names = [accounts.lichess, me].filter(Boolean), state = names.map(n => states[`lichess:${n.toLowerCase()}`]).find(Boolean);
  if (!state || await liveGame({ lichess: [accounts.lichess, me] })) return;
  const r = await fetch(`https://lichess.org/game/export/${id}?clocks=true&evals=false`, { headers: { Accept: 'application/json' } });
  if (!r.ok) return;
  const raw = await r.json();
  if (!['created', 'started'].includes(raw.status)) trophy(raw, names, state, states);
}

const link = (text, fn) => {
  const b = document.createElement('button');
  b.textContent = text;
  b.addEventListener('click', fn);
  return b;
};
async function openApp(what, page) {
  await chrome.storage.local.set(what);
  chrome.runtime.sendMessage({ open: page });
}

function note(...content) {
  const box = document.createElement('div'), p = document.createElement('p');
  box.id = 'dv-note';
  p.append(...content);
  box.append(p);
  document.body.append(box);
  return box;
}

// A trophy in the game that just ended. The room itself is updated when it is opened, together with every other new game.
function trophy(raw, names, state, states) {
  const g = names.map(n => lichessGame(raw, n.toLowerCase())).find(Boolean);
  if (!g) return;
  const times = id => Object.values(states).reduce((n, s) => n + (s.won[id]?.n || 0), 0), had = structuredClone(state);
  add(had, g, Chess);
  const now = Object.keys(had.won).filter(id => had.won[id].n > (state.won[id]?.n || 0)), first = now.filter(id => !times(id));
  // One seen before is worth a word only if it is rare.
  const id = (first.length ? first : now.filter(id => FOUND[id] / SAMPLE < 1 / 300)).sort((a, b) => (FOUND[a] || 0) - (FOUND[b] || 0))[0];
  if (!id) return;
  const { name } = TROPHIES.find(t => t.id === id), b = document.createElement('b'), box = note(first.length ? 'New trophy: ' : '', b, first.length ? '.' : ` again. That is ${times(id) + 1} times now.`);
  b.textContent = name;
  box.append(link('See it', () => openApp({ showTrophy: id }, 'trophies')), link('Close', () => box.remove()));
}

// Under a finished game: a button that plays it as a fight. Nothing is read before it is pressed.
function offerFight() {
  const at = location.pathname.match(/^\/([a-zA-Z0-9]{8})(?:[a-zA-Z0-9]{4})?(?:\/(white|black))?$/), old = document.getElementById('dv-fight'), id = at?.[1];
  if (!id || !document.querySelector(FINISHED)) return old?.remove();
  if (old) return;
  const b = link('Boss fight', () => openApp({ fightGame: { id, color: at[2] || (document.querySelector('.cg-wrap.orientation-black') ? 'black' : 'white') } }, 'fight'));
  b.id = 'dv-fight'; b.title = 'Watch this game as a boss fight';
  document.body.append(b);
}

// Remember who is signed in, so that the fights also stay shut while that account plays.
if (document.body.dataset.user) chrome.storage.local.set({ me: document.body.dataset.user });

const safe = () => afterGame().catch(e => console.debug('Trophy Room:', e.message));
safe();
offerFight();
new MutationObserver(() => { if (!done) safe(); offerFight(); }).observe(document.body, { childList: true, subtree: true });
