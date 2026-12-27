# Boss Fight

A browser extension that replays your finished chess games as boss fights, in a 3D stadium with a live crowd.
Every capture gets a short cartoon scene. It is only about the show: no engine, no advice.

- 25 capture scenes and 2 checkmate scenes, in 5 places
- "Skip scene", "Other scenes", speed control, and a 30 second vertical clip with sound
- A trophy room with 38 rare feats, read from your whole game history
- Works with Lichess and chess.com games. It stays shut while you have a live game on, and it never changes chess.com pages

## Build and install

    npm install
    npm run build

Open `chrome://extensions`, turn on Developer mode, choose "Load unpacked" and pick the `dist` folder.

## What is where

| Path | What it holds |
| --- | --- |
| `src/toon.js` | the cartoon scenes and the places |
| `src/fight.js`, `src/fight-page.js` | the fight, its timing, and its page |
| `src/trophies.js`, `src/scene.js` | the trophies and their paper scenes |
| `src/guard.js` | the check that keeps everything shut during live games |
| `static/` | manifest, pages, styles, fonts, icons, sounds |
| `tools/` | sound and icon makers, still frames of scenes |
| `tests/` | `npm test` checks the trophies; the `e2e-*` tests run in real Chrome |

The `e2e-*` tests and `tools/fight-look.mjs` read real games from a `data/` folder that is not in this repository,
and the tests also need a local certificate at `/tmp/k.pem` and `/tmp/c.pem`.

## Make it better

Forks and pull requests are welcome. A new cartoon is a good place to start: add a scene to `SCENES` in `src/toon.js`,
say in `OWN` or `ANY` which pieces can play it, and look at it with `node tools/scenes.mjs` after a build.
Two rules: nothing that helps during a live game, and no blood.

## Licence

The code, drawings and sounds made for Boss Fight are under the [MIT licence](LICENSE). The chess pieces, the font, chess.js
and the sound font keep their own licences and credits, listed in [static/THIRD_PARTY.txt](static/THIRD_PARTY.txt).

[Privacy policy](PRIVACY.md). Not affiliated with Lichess or Chess.com.
