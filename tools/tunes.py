"""Background music fitted to one video. Our own arrangements of public domain pieces, played here by a
synthesizer (FluidR3 soundfont, MIT), so no recording belongs to anyone else:
  mountain-king  "In the Hall of the Mountain King", Edvard Grieg, 1875
  fur-elise      "Fuer Elise", Ludwig van Beethoven, 1810 (calm)
  toccata        Toccata and Fugue in D minor, attributed to J. S. Bach, about 1704 (dramatic)
  and the ones listed in PIECES
Mountain King: the first phrase speeds up and ends on the key move, a chord falls on the finisher's hit, the second phrase closes the video."""
import subprocess, tempfile
import mido, numpy as np
SF = '/usr/share/sounds/sf2/FluidR3_GM.sf2'
N = {n: i for i, n in enumerate(['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'])}
def pitch(s): return N[s[:-1]] + 12 * (int(s[-1]) + 1)
# (note, eighths); '-' is a rest
A = 'B2 C#3 D3 E3 F#3 D3 F#3:2 F3 C#3 F3:2 E3 C3 E3:2 B2 C#3 D3 E3 F#3 D3 F#3 B3 A3 F#3 D3 F#3 A3:4'
C = 'F#3 G#3 A#3 B3 C#4 A#3 C#4:2 D4 A#3 D4:2 C#4 A#3 C#4:2 F#3 G#3 A#3 B3 C#4 A#3 C#4:2 D4 A#3 D4:2 C#4:4'
def tune(text):
    at = 0
    for w in text.split():
        n, _, d = w.partition(':'); d = int(d or 1); yield at, pitch(n), d; at += d
def mountain_king(move, hit, end):
    ev = []  # time, channel, note, velocity, length
    PIZZ, BASSOON, BRASS, STRINGS, TIMP = range(5)
    def phrase(text, clock, bass, loud, octave, length=32):
        for at, n, d in tune(text):
            t, l = clock(at), (clock(at + d) - clock(at)) * .7; v = int(loud * (72 + 34 * at / 32))
            ev.append((t, PIZZ, n, v + 12, l)); ev.append((t, BASSOON, n, v - 8, l))
            if octave: ev.append((t, PIZZ, n + 12, v + 4, l)); ev.append((t, STRINGS, n + 12, v - 22, l))
        for beat in range(length // 2):  # oom-pah: bass on the beat, a fifth after it
            for o, n in ((0, bass), (1, bass + 7)): ev.append((clock(beat * 2 + o), PIZZ, n + 12 * o, int(loud * 58), .15))
    phrase(A, lambda e: move * (1.18 * e / 32 - .18 * (e / 32) ** 2), pitch('B1'), .9, False)
    for i in range(10): ev.append((move - 1 + i * .1, TIMP, pitch('F#2'), 30 + i * 6, .1))
    def chord(t, v, l):
        for n in ('B1', 'F#2', 'B2', 'D3', 'F#3', 'B3'): ev.append((t, BRASS, pitch(n), v, l)); ev.append((t, STRINGS, pitch(n) + 12, v, l))
        ev.append((t, TIMP, pitch('B1'), min(127, v + 12), l))
    chord(hit, 112, .5)
    start, last = hit + .85, end - .75
    def fill(text, a, b, bass, loud):  # as much of the tune as fits between two times at a natural pace
        n = min((8, 16, 32, 64), key=lambda n: abs((b - a) / n - .23)); part, at = [], 0
        for w in (text + ' ' + text).split():
            if at < n: part.append(w); at += int(w.partition(':')[2] or 1)
        phrase(' '.join(part), lambda e: a + (b - a) * e / n, bass, loud, True, n)
    if hit - move > 3: fill(C, move + .5, hit - .3, pitch('F#1'), .75); fill(A, start, last, pitch('B1'), .85)
    else: fill(C, start, last, pitch('F#1'), .85)
    chord(last, 104, .45)
    return ev, {PIZZ: 45, BASSOON: 70, BRASS: 61, STRINGS: 48, TIMP: 47}

def render(ev, programs, sr):
    mid = mido.MidiFile(ticks_per_beat=1000); tr = mido.MidiTrack(); mid.tracks.append(tr); tr.append(mido.MetaMessage('set_tempo', tempo=1000000))
    msgs = [(0, mido.Message('program_change', channel=c, program=p)) for c, p in programs.items()]
    for t, c, n, v, l in ev:
        t = max(0, t); msgs += [(t, mido.Message('note_on', channel=c, note=n, velocity=max(1, min(127, v)))), (t + l, mido.Message('note_off', channel=c, note=n))]
    msgs.sort(key=lambda m: (round(m[0] * 1000), m[1].type == 'note_on')); prev = 0
    for t, m in msgs: k = round(t * 1000); tr.append(m.copy(time=k - prev)); prev = k
    with tempfile.TemporaryDirectory() as d:
        mid.save(d + '/m.mid')
        subprocess.run(['fluidsynth', '-ni', '-q', '-g', '0.6', '-r', str(sr), '-F', d + '/m.wav', SF, d + '/m.mid'], check=True, stdout=subprocess.DEVNULL)
        raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', d + '/m.wav', '-f', 'f32le', '-ac', '1', '-ar', str(sr), '-'], check=True, capture_output=True).stdout
    a = np.frombuffer(raw, np.float32).copy(); return a / np.abs(a).max()


def fur_elise(move, hit, end):
    # Sixteenths; the pickup comes back during the countdown and is answered when the key move lands.
    ONE = 'E5 D#5 E5 D#5 E5 B4 D5 C5 A4:3 C4 E4 A4 B4:3 E4 G#4 B4 C5:3 E4 E5 D#5'
    TWO = 'E5 D#5 E5 B4 D5 C5 A4:3 C4 E4 A4 B4:3 E4 C5 B4'
    A3, E3 = ('A2', 'E3', 'A3'), ('E2', 'E3', 'G#3')
    ev, land = [], move + .26
    def part(text, clock, chords, loud):
        for at, n, d in tune(text): ev.append((clock(at), 0, n, loud + (6 if d > 1 else 0), (clock(at + d) - clock(at)) * 1.1))
        for at, notes in chords:
            for i, n in enumerate(notes): ev.append((clock(at + i), 0, pitch(n), loud - 20, clock(at + 5) - clock(at)))
    part(ONE, lambda e: move * e / 26, ((8, A3), (14, E3), (20, A3)), 80)
    last = end - 1.3
    part(TWO, lambda e: land + (last - land) * e / 18, ((6, A3), (12, E3)), 88)
    for n in ('A2', 'E3', 'A3', 'A4'): ev.append((last, 0, pitch(n), 84, 1.2))
    return ev, {0: 0}

def toccata(move, hit, end):
    ev, ORGAN = [], 0
    def play(text, clock, octaves, v=100):
        for at, n, d in tune(text):
            for o in octaves: ev.append((clock(at), ORGAN, n + 12 * o, v, (clock(at + d) - clock(at)) * .93))
    # The two famous calls: the first opens the video, the second, an octave lower, fills the countdown.
    half = move / 2
    play('A5 G5 A5:9', lambda e: half * e / 24, (0, -1)); play('G5 F5 E5 D5 C#5:3 D5:4', lambda e: half * (13 + e) / 24, (0, -1))
    play('A4 G4 A4:9', lambda e: half + half * e / 24, (0, -1)); play('E4:2 F4:2 C#4:2 D4:4', lambda e: half + half * (13 + e) / 24, (0, -1))
    # Low D when the move lands, the diminished chord on the hit, then D major.
    for n in ('D2', 'D3'): ev.append((move + .26, ORGAN, pitch(n), 90, end - .5 - move - .26))
    turn = hit + 1.35
    for i, n in enumerate(('C#3', 'E3', 'G3', 'A#3', 'C#4', 'E4')): ev.append((hit + i * .03, ORGAN, pitch(n), 112, turn - hit - .1))
    for n in ('D3', 'F#3', 'A3', 'D4', 'F#4'): ev.append((turn, ORGAN, pitch(n), 104, end - .5 - turn))
    return ev, {ORGAN: 19}

# Pieces played as: first tune until the key move, more of it until the mate, a chord on the hit, last tune to the end.
# (note, sixteenths or eighths) as in tune(); `bass` has one root per `step` units; `pace` is seconds per unit.
PIECES = {
    # Fuer Elise as above, without the pickup
    'elise': dict(pace=.2, programs=(0, 0), step=6, chord=('A2', 'E3', 'A3', 'C4', 'E4', 'A4'),
        one='E5 D#5 E5 B4 D5 C5 A4:3 C4 E4 A4 B4:3 E4 G#4 B4 C5:3 E4 E5 D#5', bass1='A2 A2 E2 A2',
        two='E5 D#5 E5 B4 D5 C5 A4:3 C4 E4 A4 B4:3 E4 C5 B4 A4:6', bass2='A2 A2 E2 A2'),
    # Can-can, Orpheus in the Underworld, Jacques Offenbach, 1858
    'can-can': dict(pace=.155, programs=(61, 48), step=4, chord=('C3', 'G3', 'C4', 'E4', 'G4', 'C5'),
        one='C5:4 D5 F5 E5 D5 G5:2 G5:2 G5 A5 E5 F5 D5:2 D5:2 D5 F5 E5 D5 C5 C6 B5 A5 G5 F5 E5 D5', bass1='C3 G2 C3 C3 G2 G2 C3 G2',
        two='C5:4 D5 F5 E5 D5 G5:2 G5:2 G5 A5 E5 F5 D5:2 D5:2 D5 F5 E5 D5 C5 G5 D5 E5 C5:4', bass2='C3 G2 C3 C3 G2 G2 C3 C3'),
    # Badinerie, Orchestral Suite No. 2, Johann Sebastian Bach, about 1739
    'badinerie': dict(pace=.14, programs=(73, 48), step=4, chord=('B1', 'F#2', 'B2', 'D3', 'F#3', 'B3'),
        one='B5:2 D6 B5 F#5:2 B5 F#5 D5:2 F#5 D5 B4:4', bass1='B2 B2 B2 B2',
        two='F#4 B4 D5 B4 C#5 B4 C#5 B4 A#4 C#5 E5 C#5 D5:2 B4:2', bass2='B2 F#2 F#2 B2'),
    # Funeral march, Piano Sonata No. 2, Frederic Chopin, 1839
    'funeral-march': dict(pace=.125, programs=(0, 0), step=4, chord=('A#1', 'F2', 'A#2', 'C#3', 'F3', 'A#3'),
        one='A#3:4 A#3:3 A#3 A#3:8 C#4:3 C4 C4:3 A#3 A#3:3 A3 A#3:4', bass1='A#2 F#2 A#2 F#2 A#2 F#2 A#2 F#2',
        two='A#4:4 A#4:3 A#4 A#4:8 C#5:3 C5 C5:3 A#4 A#4:3 A4 A#4:4', bass2='A#2 F#2 A#2 F#2 A#2 F#2 A#2 F#2'),
    # Rondo alla Turca, Piano Sonata No. 11, Wolfgang Amadeus Mozart, about 1783
    'turkish-march': dict(pace=.125, programs=(0, 0), step=4, chord=('A2', 'E3', 'A3', 'C4', 'E4', 'A4'),
        one='B4 A4 G#4 A4 C5:4 D5 C5 B4 C5 E5:4 F5 E5 D#5 E5 B5 A5 G#5 A5 B5 A5 G#5 A5 C6:4', bass1='A2 A2 A2 A2 A2 A2 A2 A2',
        two='A5:2 C6:2 B5:2 A5:2 G5:2 A5:2 B5:2 A5:2 G5:2 A5:2 B5:2 A5:2 G5:2 F#5:2 E5:4', bass2='E2 E2 E2 E2 E2 E2 B2 E2'),
    # Symphony No. 40 in G minor, first movement, Wolfgang Amadeus Mozart, 1788
    'symphony-40': dict(pace=.15, programs=(48, 48), step=4, chord=('G2', 'D3', 'G3', 'A#3', 'D4', 'G4'),
        one='D#5 D5 D5:2 D#5 D5 D5:2 D#5 D5 D5:2 A#5:4 A#5 A5 G5:2 G5 F5 D#5:2 D#5 D5 C5:2 C5:4', bass1='G2 G2 G2 G2 G2 G2 C3 C3',
        two='D5 C5 C5:2 D5 C5 C5:2 D5 C5 C5:2 A5:4 A5 G5 F#5:2 F#5 D#5 D5:2 D5 C5 A#4:2 A#4:4', bass2='D2 D2 D2 D2 D2 D2 G2 G2'),
    # Swan Lake, theme of the swans, Pyotr Ilyich Tchaikovsky, 1876
    'swan-lake': dict(pace=.23, programs=(68, 48), step=4, chord=('B1', 'F#2', 'B2', 'D3', 'F#3', 'B3'),
        one='F#5:4 B4 C#5 D5 E5 F#5:3 D5 F#5:3 D5 F#5:3 B4 D5 B4 G4 D5 B4:4 E5 D5 C#5:2', bass1='B2 B2 B2 B2 B2 G2 G2 F#2',
        two='F#5:4 B4 C#5 D5 E5 F#5:3 D5 F#5:3 D5 F#5:3 B4 D5 B4 G4 D5 B4:8', bass2='B2 B2 B2 B2 B2 G2 E2 B2'),
    # Symphony No. 5 in C minor, first movement, Ludwig van Beethoven, 1808
    'symphony-5': dict(pace=.17, programs=(48, 48), step=8, chord=('C2', 'G2', 'C3', 'D#3', 'G3', 'C4'),
        one='G4 G4 G4 D#4:5 F4 F4 F4 D4:5 G4 G4 G4 D#4 G#4 G#4 G#4 G4 D#5 D#5 D#5 C5:5', bass1='C2 G2 C2 C2',
        two='G4 G4 G4 D4 G#4 G#4 G#4 G4 F5 F5 F5 D5:5 G5 G5 F5 D#5 G5 G5 F5 D#5 G5 G5 F5 D#5 C5:4', bass2='G2 G2 C2 C2'),
}
def length(text): return sum(int(w.partition(':')[2] or 1) for w in text.split())
def piece(name):
    p = PIECES[name]
    assert all(length(p[a]) == len(p[b].split()) * p['step'] for a, b in (('one', 'bass1'), ('two', 'bass2'))), name
    def play(move, hit, end):
        ev = []
        full = [(list(tune(p[a])), [pitch(n) for n in p[b].split()], length(p[a])) for a, b in (('one', 'bass1'), ('two', 'bass2'))]
        def run(a, b, loud, grow=0, first=0):
            # Whole beats of the tune between two times, as close as possible to its own pace.
            units = max(4, round((b - a) / p['pace'] / 4) * 4); u = (b - a) / units; at = 0; part = first
            while at < units:
                notes, bass, size = full[part % 2]; part += 1
                for s, n, d in notes:
                    if at + s >= units: break
                    v = int(loud + grow * (at + s) / units); l = min(d, units - at - s) * u
                    ev.append((a + (at + s) * u, 0, n, v, l * .92)); ev.append((a + (at + s) * u, 1, n - 12, v - 26, l * .92))
                for i, n in enumerate(bass):
                    for j in range(0, p['step'], 2):
                        if at + i * p['step'] + j < units: ev.append((a + (at + i * p['step'] + j) * u, 1, n + (7 if j % 4 else 0), int(loud - 22), u * 1.7))
                at += size
        def chord(t, l):
            for n in p['chord']: ev.append((t, 0, pitch(n), 112, l)); ev.append((t, 1, pitch(n), 104, l))
        run(0, move, 80, 24)
        if hit - move > 3: run(move + .5, hit - .3, 84, 16, 1)
        chord(hit, .55); run(hit + .85, end - .75, 92); chord(end - .75, .6)
        return ev, dict(enumerate(p['programs']))
    return play

TRACKS = {**{n: piece(n) for n in PIECES}, 'mountain-king': mountain_king, 'fur-elise': fur_elise, 'toccata': toccata}
def make(move, hit, end, sr, track='mountain-king'): return render(*TRACKS[track](move, hit, end), sr)

if __name__ == '__main__':  # python3 music.py out.mp3 track [move hit end]; the defaults are TIMES in js/reel.js
    import sys, soundfile as sf
    move, hit, end = map(float, sys.argv[3:6] or (6, 7.31, 11))
    a = make(move, hit, end, 44100, sys.argv[2])[:int((end + .1) * 44100)]; a[-4410:] *= np.linspace(1, 0, 4410)
    with tempfile.TemporaryDirectory() as d:
        sf.write(d + '/m.wav', a * .8, 44100)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', d + '/m.wav', '-b:a', '96k', sys.argv[1]], check=True)
