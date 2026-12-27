// Every sound is made here, from noise and simple tones.
export function player(ctx, out = ctx.destination) {
  const master = ctx.createGain();
  master.gain.value = .5;
  master.connect(out);
  const hiss = ctx.createBuffer(1, ctx.sampleRate * .4, ctx.sampleRate), d = hiss.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const noise = (at, length, type, freq, level) => {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = hiss; f.type = type; f.frequency.value = freq;
    g.gain.setValueAtTime(level, at); g.gain.exponentialRampToValueAtTime(.001, at + length);
    s.connect(f).connect(g).connect(master); s.start(at, Math.random() * .1, length + .05);
  };
  const tone = (at, freq, length, level, type = 'sine', to = freq) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, at); o.frequency.exponentialRampToValueAtTime(to, at + length);
    g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(level, at + .008); g.gain.exponentialRampToValueAtTime(.0001, at + length);
    o.connect(g).connect(master); o.start(at); o.stop(at + length + .05);
  };
  const play = {
    pop: at => { noise(at, .05, 'highpass', 2600, .16); tone(at, 420 + Math.random() * 260, .06, .05, 'triangle'); },
    step: at => { noise(at, .06, 'bandpass', 900, .5); tone(at, 210, .09, .25, 'triangle', 130); },
    slam: at => { noise(at, .22, 'lowpass', 700, 1.1); tone(at, 130, .5, .9, 'sine', 38); noise(at + .02, .3, 'highpass', 3000, .22); },
    chord: (at, tier) => {
      const notes = [[392, 494, 587], [392, 494, 587, 784], [392, 494, 587, 784, 988], [294, 440, 587, 740, 880, 1175]][tier];
      notes.forEach((f, i) => { tone(at + i * .085, f, 1.5, .2, 'triangle'); tone(at + i * .085, f * 2, .8, .05); });
    },
  };
  return { cues: (list, tier, from = ctx.currentTime + .03) => list.forEach(([t, name]) => play[name](from + t, tier)), stop: () => { master.gain.value = 0; } };
}
