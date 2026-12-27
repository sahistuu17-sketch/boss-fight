// The game in a Lichess address: lichess.org/game/abcdefgh/black, the older lichess.org/abcdefgh, a player's own 12 letter address, or a bare id.
export function gameAddress(text) {
  const m = text.match(/^(?:(?:https?:\/\/)?(?:www\.)?lichess\.org\/)?(?:game\/)?([a-zA-Z0-9]{8})(?:[a-zA-Z0-9]{4})?(?:\/(white|black))?\/?(?:[?#].*)?$/);
  return m && { id: m[1], color: m[2] };
}
