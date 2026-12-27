set -e
cd "$(dirname "$0")"
rm -rf dist; cp -r static dist
npx esbuild src/content.js src/worker.js fight=src/fight-page.js trophies=src/trophies-page.js --bundle --format=iife --outdir=dist --log-level=warning
