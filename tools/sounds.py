"""Every sound of Boss Fight, made here: python3 tools/sounds.py -> static/sounds/*.ogg
Music: own arrangements of Edvard Grieg (1875) and Frederic Chopin (1839), played by the FluidR3 sound font (MIT)."""
import sys, os, subprocess, numpy as np
from tunes import tune, pitch, render, A, C
SR = 48000; rng = np.random.default_rng(4); ev = []; out = np.zeros(SR)
def put(t, x, g=1.0): i = int(t * SR); x = x[:max(0, len(out) - i)]; out[i:i + len(x)] += g * x
T = lambda d: np.arange(int(SR * d)) / SR
def band(x, lo, hi): f = np.fft.rfft(x); q = np.fft.rfftfreq(len(x), 1 / SR); f *= 1 / (1 + (lo / np.maximum(q, 1)) ** 6) / (1 + (q / hi) ** 6); return np.fft.irfft(f, len(x))
def nz(d, lo, hi): x = band(rng.standard_normal(int(SR * d)), lo, hi); return x / np.abs(x).max()
def boom(d, a, b, k=9): t = T(d); return np.sin(2 * np.pi * (b * t + (a - b) * (1 - np.exp(-t * 22)) / 22)) * np.exp(-t * k)
def thump(): return .8 * boom(.25, 190, 70, 16) + .5 * nz(.25, 300, 2500) * np.exp(-T(.25) * 45)
def slash(): t = T(.4); return .9 * nz(.4, 2500, 11000) * np.exp(-((t - .06) / .05) ** 2) + .25 * np.sin(2 * np.pi * 3100 * t) * np.exp(-t * 14) + .4 * thump_pad(.4)
def thump_pad(d): x = np.zeros(int(SR * d)); y = thump(); x[:len(y)] = y; return x
def cannon(): t = T(.8); return 1.1 * boom(.8, 170, 42, 5) + .8 * nz(.8, 60, 900) * np.exp(-t * 7)
def squash(): t = T(.5); return .9 * boom(.5, 240, 48, 9) + .5 * nz(.5, 200, 1600) * np.exp(-t * 20)
def whirl(): t = T(.6); return .7 * nz(.6, 500, 5000) * np.exp(-((t - .15) / .14) ** 2) * (1 + .6 * np.sin(2 * np.pi * 17 * t)) + .5 * boom(.6, 150, 50, 7)
def clap(d, people, rate=4.6):
    n = int(SR * d); hits = np.zeros((5, n)); x = np.zeros(n + 2 * SR)
    for p in range(people):
        t, own, g = rng.uniform(0, .35), rate * rng.uniform(.75, 1.25), rng.uniform(.3, 1) ** 2
        while t < d: hits[p % 5, min(n - 1, int(t * SR))] += g * rng.uniform(.7, 1); t += (1 + rng.normal(0, .06)) / own
    for k, f in enumerate((900, 1200, 1500, 1900, 2500)):  # five kinds of hands
        kn = int(.05 * SR); body = band(rng.standard_normal(kn), f * .6, f * 1.9) * np.exp(-np.arange(kn) / SR * 210); y = np.convolve(np.concatenate([hits[k], np.zeros(2 * SR)]), body / np.abs(body).max())[:len(x)]; x += y
    room = rng.standard_normal(int(.7 * SR)) * np.exp(-T(.7)[:int(.7 * SR)] * 8); room[0] = 0; m = len(x) + len(room); wet = np.fft.irfft(np.fft.rfft(x, m) * np.fft.rfft(room, m), m)[:len(x)]
    y = x / np.abs(x).max() + .45 * wet / np.abs(wet).max(); y = y[:n]; return y / np.abs(y).max()
def boo(d, n=55):
    t = T(d); x = np.zeros(len(t))
    for i in range(n):
        f0, a, l = rng.uniform(105, 235), rng.uniform(0, .5), rng.uniform(.9, 1.7); y = np.zeros(len(t)); s = a
        while s < d - .3: k = (t > s) & (t < s + l); u = (t[k] - s) / l; f = f0 * (1.08 - .22 * u) * (1 + .012 * np.sin(2 * np.pi * 5 * t[k] + i)); y[k] += (2 * (np.cumsum(f) / SR % 1) - 1) * np.sin(np.pi * u) ** .5; s += l + rng.uniform(.12, .4)
        x += y * rng.uniform(.4, 1)
    y = band(x, 230, 520) + .22 * band(x, 700, 1000); return y / np.abs(y).max()
def voices(d, n, rise):
    t = T(d); x = np.zeros(len(t))
    for i in range(n):
        f0 = rng.uniform(150, 420); a = rng.uniform(0, .18); f = f0 * (1 + rise * np.clip((t - a) / .3, 0, 1) - .25 * np.clip((t - d * .5) / d, 0, 1)) * (1 + .012 * np.sin(2 * np.pi * rng.uniform(4, 7) * t + i)); ph = np.cumsum(f) / SR
        x += (2 * (ph % 1) - 1) * np.clip((t - a) / .08, 0, 1) * rng.uniform(.4, 1)
    y = band(x, 500, 1500) + .35 * band(x, 2300, 3300) + .15 * band(x, 100, 500) + .0; y = y / np.abs(y).max(); return y * np.exp(-np.clip(t - d * .35, 0, None) * 2.6 / d * 2) * np.clip((d - t) / .15, 0, 1)

def save(name, x, peak=.85, fade=.05):
    x = np.tanh(x / np.abs(x).max() * 1.4); x *= peak / np.abs(x).max(); k = int(fade * SR)
    if k: x[-k:] *= np.linspace(1, 0, k)
    os.makedirs('static/sounds', exist_ok=True)
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libopus', '-b:a', '56k', f'static/sounds/{name}.ogg'], input=(x * 32767).astype('<i2').tobytes(), check=True)
def music(name, length, prg, **k):
    m = render(ev, prg, SR)[:int(length * SR)]; save(name, np.pad(m, (0, int(length * SR) - len(m))), **k); ev.clear()

# ---- the fight ----
PIZZ, BASSOON, BRASS, STR, TIMP, CHOIR = range(6); PRG = {PIZZ: 45, BASSOON: 70, BRASS: 61, STR: 48, TIMP: 47, CHOIR: 52}
def chord(t, v, l, notes=('B1', 'F#2', 'B2', 'D3', 'F#3', 'B3')):
    for n in notes: ev.extend([(t, BRASS, pitch(n), v, l), (t, STR, pitch(n) + 12, v, l)])
    ev.append((t, TIMP, pitch('B1'), min(127, v + 12), l))
def roll(a, b, lo, hi, n='F#2'):
    k = int((b - a) / .075)
    for i in range(k): ev.append((a + i * .075, TIMP, pitch(n), int(lo + (hi - lo) * i / k), .1))
def phrase(text, clock, off, bass, loud, octave):
    for at, n, d in tune(text):
        t, l = clock(off + at), (clock(off + at + d) - clock(off + at)) * .75; v = int(loud * (76 + 30 * at / 32))
        ev.extend([(t, PIZZ, n, v + 14, l), (t, BASSOON, n, v, l)])
        if octave: ev.extend([(t, PIZZ, n + 12, v + 6, l), (t, STR, n + 12, v - 8, l)])
        if octave > 1: ev.append((t, BRASS, n, v - 6, l))
    for b in range(16):
        for o, n in ((0, bass), (1, bass + 7)): ev.append((clock(off + b * 2 + o), PIZZ, n + 12 * o, int(loud * 66), .15))
        if octave: ev.append((clock(off + b * 2), TIMP, bass + 12, int(loud * (52 + b * 2)), .15))

step = .185; clock = lambda e: e * step
phrase(A, clock, 0, pitch('B1'), .82, 0); phrase(C, clock, 32, pitch('F#1'), .88, 1); phrase(A, clock, 64, pitch('B1'), .92, 1); phrase(C, clock, 96, pitch('F#1'), 1.0, 2)
music('fight', 128 * step, PRG, fade=0)
roll(0, .9, 20, 85, 'B1'); chord(.95, 116, .9); roll(1.75, 2.75, 20, 80); music('intro', 3, PRG)
chord(0, 125, 1.0, ('B1', 'F#2', 'B2', 'D#3', 'F#3', 'B3', 'D#4')); s = .105
for at, n, d in tune('B3 C#4 D#4 E4 F#4 D#4 F#4 B4:3'): ev.extend([(1.15 + at * s, BRASS, n, 104, d * s * .9), (1.15 + at * s, STR, n + 12, 92, d * s * .9), (1.15 + at * s, PIZZ, n, 100, .2)])
chord(1.15 + 11 * s + .15, 116, 1.1, ('B1', 'F#2', 'B2', 'D#3', 'F#3', 'B3', 'D#4')); music('win', 4.5, PRG)
chord(0, 122, .8); s = .16
for at, n, d in tune('B2:3 B2:2 B2:1 B2:3 D3:2 C#3:1 C#3:2 B2:1 B2:2'): ev.extend([(.95 + at * s, BRASS, n, 100, d * s), (.95 + at * s, BASSOON, n, 104, d * s), (.95 + at * s, STR, n - 12, 80, d * s)])
for i in range(7): ev.append((.95 + i * s * 3, TIMP, pitch('B1'), 80, .2))
music('loss', 4.8, PRG)
chord(0, 84, .6, ('D2', 'A2', 'D3', 'F#3', 'A3')); chord(.7, 78, .6, ('C2', 'G2', 'C3', 'E3', 'G3')); chord(1.4, 84, 1.4, ('D2', 'A2', 'D3', 'F#3', 'A3')); music('draw', 3.4, PRG)
for n, f in dict(thump=thump, squash=squash, slash=slash, cannon=cannon, whirl=whirl).items(): save(n, f())
def env(x, a, b): t = T(len(x) / SR)[:len(x)]; d = len(x) / SR; return x * np.clip(t / max(a, .001), 0, 1) * np.clip((d - t) / b, 0, 1)
save('clap', env(clap(2.2, 80), .01, 1.1)); save('applause', env(clap(5, 150, 5.2), .4, 1.2)); save('roar', voices(2.6, 60, .35)); save('cheer', voices(1.1, 26, .25)); save('gasp', voices(1.0, 30, -.22)); save('boo', env(boo(3.6), .3, .5))

# ---- the cartoons ----
PIZZ, BASSOON, BRASS, FLUTE, TIMP, WOOD = range(6); PRG = {PIZZ: 45, BASSOON: 70, BRASS: 61, FLUTE: 73, TIMP: 47, WOOD: 115}
def slide(d, a, b, vib=0): t = T(d); return np.sin(2 * np.pi * np.cumsum(a * (b / a) ** (t / d) * (1 + .03 * vib * np.sin(2 * np.pi * 9 * t))) / SR) * np.clip(t / .02, 0, 1) * np.clip((d - t) / .06, 0, 1)
def ting(f=2600, d=.7): t = T(d); return (np.sin(2 * np.pi * f * t) + .5 * np.sin(2 * np.pi * f * 1.51 * t)) * np.exp(-t * 8) * .6
def play(text, t, step, voices, loud=92, short=.8, up=0):
    for at, n, d in tune(text): ev.extend((t + at * step, v, n + up, loud, d * step * short) for v in voices)
def chord(t, notes, v=104, l=.35): ev.extend((t, i, pitch(n), v, l) for n in notes.split() for i in (BRASS, PIZZ))
def cue0(kind, t, d):
    if kind == 'march':
        for i in range(int(d / .33)): ev.append((t + i * .33, TIMP, pitch('C2' if i % 2 == 0 else 'G1'), 74, .2))
        play('C4 E4 G4:2 E4 G4 C5:2 G4 E4', t, d / 10, (BASSOON, PIZZ), 90)
    elif kind == 'huh': put(t, slide(.22, 420, 900), .22); ev.append((t + .22, WOOD, 76, 100, .1))
    elif kind == 'draw': tt = T(.5); put(t, nz(.5, 3500, 11000) * np.clip(tt / .3, 0, 1) * np.exp(-np.clip(tt - .3, 0, None) * 18), .22); put(t + .3, ting(3100), .14)
    elif kind == 'slice': put(t - .08, nz(.36, 2500, 11000) * np.exp(-((T(.36) - .09) / .05) ** 2), .62); put(t, ting(3600, .9), .2); put(t, boom(.2, 200, 80, 18), .4)
    elif kind == 'creak': tt = T(.5); put(t, np.sign(np.sin(2 * np.pi * np.cumsum(38 + 60 * tt) / SR)) * .3 * band(rng.standard_normal(len(tt)), 300, 1800), .5); put(t, slide(.48, 900, 260, 1), .16)
    elif kind in ('thud', 'thud2'): put(t, boom(.45, 210, 60, 10), .75); put(t, nz(.3, 150, 1400) * np.exp(-T(.3) * 18), .3)
    elif kind == 'tada': play('G4 C5 E5 G5:4', t, .11, (BRASS, FLUTE), 100); chord(t + .33, 'C3 G3 C4 E4', 104, .6)
    elif kind == 'whistle': play('E5 G5 E5 C5 D5 E5 C5:2', t, d / 8, (FLUTE,), 78)
    elif kind == 'leap': put(t, slide(.5, 380, 1500), .24)
    elif kind == 'pants': put(t, slide(.3, 1300, 240), .3); put(t + .3, boom(.25, 260, 90, 16), .4); play('E4 D#4 D4 C#4:3', t + .4, .11, (BASSOON,), 96)
    elif kind == 'run':
        for i in range(12): put(t + i * .06, boom(.08, 330 + 30 * (i % 2), 180, 45), .3)
        put(t + .1, nz(.8, 600, 5000) * np.sin(np.pi * T(.8) / .8) ** 2, .12)
    elif kind == 'gulp': put(t + .2, slide(.16, 300, 140), .4); [ev.append((t + i * .09, WOOD, 72 + i % 2, 62, .05)) for i in range(14)]
    elif kind == 'wind': put(t, slide(.7, 260, 620, 1), .2)
    elif kind == 'boot': put(t, boom(.7, 190, 44, 6), 1.0); put(t, nz(.4, 100, 2500) * np.exp(-T(.4) * 16), .5)
    elif kind == 'fall': put(t, slide(1.1, 520, 2300, 1), .2)
    elif kind == 'ting': put(t, ting(2900, .9), .34)
    elif kind == 'pop': put(t, slide(.09, 500, 1300), .45); put(t + .08, ting(2100, .5), .15)

def low(kind, t):
    if kind == 'cannon2': put(t, boom(.8, 170, 42, 6), 1.0); put(t, nz(.6, 60, 1400) * np.exp(-T(.6) * 9), .6); put(t, ting(1300, .4), .12)
def cue(kind, t, d):
    if kind == 'steps': [put(t + i * .13, boom(.08, 240 + 60 * (i % 2), 110, 40), .35) for i in range(max(1, int(d / .13)))]
    elif kind == 'whistle2': put(t, slide(.16, 1000, 1500), .13); put(t + .2, slide(.28, 1500, 1050, 1), .13)
    elif kind == 'fall2': put(t, slide(.38, 1800, 420), .2)
    elif kind == 'puffs': [put(t + i * .22, nz(.18, 700, 4000) * np.sin(np.pi * T(.18) / .18), .22) or put(t + i * .22, slide(.18, 260 + 90 * i, 340 + 90 * i), .16) for i in range(3)]
    elif kind == 'splat': put(t, nz(.35, 200, 2600) * np.exp(-T(.35) * 16) * (1 + .6 * np.sin(2 * np.pi * 34 * T(.35))), .8); put(t, slide(.2, 420, 130), .4)
    elif kind == 'magic': [put(t + i * .045, ting(1400 * 2 ** ([0, 4, 7, 12, 16, 19, 24, 28][i] / 12), .5), .13) for i in range(8)]
    elif kind == 'poof': put(t, nz(.6, 250, 3500) * np.exp(-T(.6) * 8), .7); put(t, boom(.3, 260, 90, 14), .4)
    elif kind == 'ribbit': [put(t + o, slide(.13, a, a * 1.5) * (.5 + .5 * np.sign(np.sin(2 * np.pi * 46 * T(.13)))), .6) for o, a in ((0, 210), (.17, 250))]
    elif kind == 'kiss': put(t, slide(.12, 900, 2100), .4); put(t + .12, nz(.05, 1500, 7000) * np.exp(-T(.05) * 60), .4)
    elif kind == 'sigh': put(t, slide(.7, 900, 480, 1), .22)
    elif kind == 'wind2': tt = T(1.7); put(t, nz(1.7, 300, 2600) * np.sin(np.pi * tt / 1.7) * (.6 + .4 * np.sin(2 * np.pi * (3 + 3 * tt) * tt)), .5)
    elif kind == 'whirl': put(t, whirl(), .5)
    elif kind == 'dong': tt = T(1.3); put(t, sum(a * np.sin(2 * np.pi * 220 * f * tt) * np.exp(-tt * k) for f, a, k in ((1, .6, 2.5), (2, .4, 3.5), (2.4, .35, 4), (3, .25, 5), (4.5, .2, 8))), .7); put(t, boom(.12, 700, 300, 30), .3)
    elif kind == 'roll': tt = T(d); put(t, nz(d, 60, 420) * (.6 + .4 * np.sin(2 * np.pi * 13 * tt)) * np.clip(tt / .2, 0, 1), .5)
    elif kind == 'strike': put(t, boom(.4, 260, 70, 11), .7); [put(t + o, boom(.1, f, f * .6, 34), .6) for o, f in ((0, 900), (.05, 1200), (.09, 760), (.15, 1050), (.24, 840))]; put(t, nz(.3, 800, 6000) * np.exp(-T(.3) * 22), .4)
    elif kind == 'slurp': tt = T(.5); put(t, nz(.5, 500, 5000) * (tt / .5) * (.5 + .5 * np.sin(2 * np.pi * 30 * tt)), .4); put(t, slide(.5, 260, 1300), .22)
    elif kind == 'munch': [put(t + i * .2, nz(.11, 250, 1900) * np.exp(-T(.11) * 26), .5) for i in range(int(d / .2))]
    elif kind == 'burp': tt = T(.42); put(t, band(np.sign(np.sin(2 * np.pi * np.cumsum(95 - 60 * tt + 9 * np.sin(2 * np.pi * 17 * tt)) / SR)), 90, 800) * np.sin(np.pi * tt / .42) ** .6, .7)
    elif kind == 'cannon2': low(kind, t)
    else: cue1(kind, t, d)
def cue1(kind, t, d):
    if kind in ('stomp', 'gallop'):
        gap = .39 if kind == 'stomp' else .105
        for i in range(int(d / gap)): put(t + i * gap, boom(.2, 150, 52, 15) if kind == 'stomp' else boom(.07, 420 if i % 4 != 3 else 330, 210, 50), .8 if kind == 'stomp' else .4 * (i % 4 != 3))
        if kind == 'stomp': play('C3:2 G2:2 C3:2 G2:2', t, d / 8, (BASSOON, BRASS), 84)
    elif kind == 'fuse': tt = T(d); put(t, nz(d, 3500, 9000) * (.4 + .6 * tt / d) * (.7 + .3 * np.sin(2 * np.pi * 23 * tt)), .2)
    elif kind == 'cough': [put(t + i * .22, nz(.14, 300, 1500) * np.exp(-T(.14) * 22), .45) for i in range(2)]
    elif kind == 'stroll': play('E4 G4 C5 G4 E4 G4 C5:2', t, d / 8, (PIZZ, FLUTE), 84)
    elif kind in ('bonk', 'bonk2'): put(t, boom(.28, 900, 340, 14), .7); put(t, boom(.4, 210, 70, 11), .6); put(t + .03, slide(.4, 420, 200, 3), .22); kind == 'bonk2' and put(t + .1, slide(.5, 700, 140), .25)
    elif kind == 'boing': tt = T(.6); put(t, np.sin(2 * np.pi * np.cumsum(260 + 160 * np.sin(2 * np.pi * 9 * tt) * np.exp(-tt * 4)) / SR) * np.exp(-tt * 5), .5)
    elif kind == 'waddle': [put(t + i * .2, slide(.09, 300 + 90 * (i % 2), 420 + 90 * (i % 2)), .3) for i in range(int(d / .2))]
    elif kind == 'laugh': play('G4 E4 G4 E4 G4 E4 C4', t, d / 7, (BRASS,), 88, .5)
    elif kind in ('fight', 'tussle'):
        for i in range(int(d / .13)): put(t + i * .13 + rng.uniform(0, .05), boom(.12, rng.uniform(170, 420), 80, 22), .5); i % 3 == 0 and put(t + i * .13, nz(.09, 700, 5000) * np.exp(-T(.09) * 40), .4)
        if kind == 'fight': play('C5 B4 C5 B4 C5 D5 C5 B4 C5 B4 C5 E5 D5 C5 B4 A4', t, d / 16, (PIZZ, FLUTE), 100)
    elif kind == 'drop': put(t, slide(1.0, 1900, 190), .26)
    else: cue0(kind, t, d)
import json
for name, s in json.loads(subprocess.run(['node', '-e', "import('./src/toon.js').then(m => console.log(JSON.stringify(m.SCENES, (k, v) => typeof v === 'function' ? undefined : v)))"], capture_output=True, text=True, check=True).stdout).items():
    out = np.zeros(int(SR * s['length'])); put(0, nz(.3, 500, 4000) * np.sin(np.pi * T(.3) / .3), .1)
    # The fight music plays behind a capture, so its own tunes stay out; only the two mates have music of their own.
    a, b, speed = s.get('run', (0, 99, 1)); short = name not in ('boot', 'trap')
    for q in s['cues']:
        kind, t, d = q[1], (q[0] - a) / speed, (q[2] if len(q) > 2 else 0) / speed
        if short: kind = dict(march='steps', chase='steps', stroll='steps', whistle='', tada='', laugh='waddle', pants='leap', fight='tussle').get(kind, kind)
        if kind and -.05 <= t < len(out) / SR - .05: cue(kind, max(0, t), d)
    m = render(ev, PRG, SR)[:len(out)]; out[:len(m)] += .6 * m; ev.clear(); save('toon-' + name, out, .85, .2)
