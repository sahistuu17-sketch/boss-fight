// Plays the sounds of a fight from any moment of it. All sounds are files of this extension, see sounds.py.
import { SCENES } from './toon.js';
export const NAMES = ['fight', 'intro', 'win', 'loss', 'draw', 'thump', 'squash', 'slash', 'cannon', 'whirl', 'clap', 'applause', 'roar', 'cheer', 'gasp', 'boo', ...Object.keys(SCENES).map(n => `toon-${n}`)];
let ctx, files;
export async function open() {
  ctx ??= new AudioContext();
  files ??= Promise.all(NAMES.map(async n => [n, await ctx.decodeAudioData(await (await fetch(`sounds/${n}.ogg`)).arrayBuffer())])).then(Object.fromEntries);
  files.catch(() => { files = null; });
  await ctx.resume();
  return { ctx, files: await files };
}
export async function band(out) {
  const { ctx, files } = await open(), master = ctx.createGain(), press = ctx.createDynamicsCompressor();
  let on = [];
  master.gain.value = .75; master.connect(press).connect(out || ctx.destination);
  const start = (name, when, gain, rate = 1, skip = 0, loop = 0) => {
    const s = ctx.createBufferSource(), g = ctx.createGain(), b = files[name]; s.buffer = b; s.playbackRate.value = rate; g.gain.value = gain; s.connect(g).connect(master);
    if (loop) { s.loop = true; s.start(when, skip % b.duration); g.gain.setValueAtTime(gain, Math.max(when, when + loop - .12)); g.gain.linearRampToValueAtTime(0, when + loop); s.stop(when + loop); } else if (skip * rate < b.duration) s.start(when, skip * rate);
    on.push(s); s.onended = () => { on = on.filter(x => x !== s); };
  };
  const stop = () => { for (const s of on) try { s.stop(); } catch { /* not started yet */ } on = []; };
  return {
    stop, close: () => { stop(); press.disconnect(); },
    // cues from fight.js; T is the moment of the show, speed how fast it runs
    from(cues, T, speed = 1) {
      stop(); const now = ctx.currentTime + .02;
      for (const [t, name, gain, length, at = 0] of cues) {
        const wait = (t - T) / speed, late = Math.max(0, -wait);
        if (length) { if (t + length > T) start(name, now + Math.max(0, wait), gain, 1, at + late, length / speed - late); }
        else if (t + files[name].duration > T) start(name, now + Math.max(0, wait), gain, name.startsWith('toon') ? speed : 1, late * (name.startsWith('toon') ? 1 : speed));
      }
    },
  };
}
