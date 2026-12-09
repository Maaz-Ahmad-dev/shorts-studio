# Sound for "The Spotlight Effect" (~40 s): synthesized SFX + an original score under the acted voice.
# Frames come from ../voice/beats.json (the same word beats as pirate/src/videos/titanic/story.ts).
import numpy as np, subprocess, json
from scipy.io import wavfile
from scipy.signal import butter, sosfilt
B = json.load(open("../voice/beats.json")); W = B["W"]
SR = 48000; FPS = 30; TOTAL = B["TOTAL"]; DUR = TOTAL / FPS; N = int(SR * DUR); BLACK = B["BLACK"]
FF = r"<ENGINE>/out/ffbin/ffmpeg.exe"
rng = np.random.default_rng(11)
T = lambda f: f / FPS
def buf(): return np.zeros(N)
def put(dst, sig, t0, g=1.0):
    i = int(t0 * SR); j = min(N, i + len(sig))
    if i < 0: sig = sig[-i:]; i = 0
    if j > i: dst[i:j] += g * sig[: j - i]
def mix(*sigs):
    n = max(len(x) for x in sigs); o = np.zeros(n)
    for x in sigs: o[:len(x)] += x
    return o
def env(n, a=0.005, r=0.1):
    e = np.ones(n); na = max(1, min(n, int(a * SR))); nr = max(1, min(n, int(r * SR)))
    e[:na] = np.linspace(0, 1, na); e[-nr:] *= np.linspace(1, 0, nr); return e
def lp(x, fc, o=4): return sosfilt(butter(o, fc, "low", fs=SR, output="sos"), x)
def hp(x, fc, o=4): return sosfilt(butter(o, fc, "high", fs=SR, output="sos"), x)
def bp(x, lo, hi, o=4): return sosfilt(butter(o, [lo, hi], "band", fs=SR, output="sos"), x)
def tt(d): return np.arange(int(d * SR)) / SR
def noise(d): return rng.standard_normal(int(d * SR))
def sweep(f0, f1, d, kind="sine"):
    t = tt(d); f = np.interp(t, [0, d], [f0, f1]); ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) if kind == "sine" else 2 * ((ph / (2 * np.pi)) % 1) - 1
def smoothbox(x, k):
    c = np.cumsum(np.concatenate([np.zeros(k // 2 + 1), x, np.full(k, x[-1])])); return (c[k:k + len(x)] - c[:len(x)]) / k
def span(a, b): x = np.zeros(N); x[int(T(a) * SR):int(T(b) * SR)] = 1; return smoothbox(x, int(0.25 * SR))

sfx, mus, bed = buf(), buf(), buf()

# ---------------- SFX building blocks ----------------
def wave_crash(d=2.2, big=1.0):
    t = tt(d); w = lp(noise(d), 2500) * (np.minimum(1, t / 0.05) * np.exp(-t * 1.6)) + 0.6 * lp(noise(d), 600) * np.exp(-t * 1.0) * np.minimum(1, t / 0.2)
    return w * big
def wash(d=2.5):
    t = tt(d); return bp(noise(d), 300, 5000) * np.sin(np.pi * t / d) ** 2
def gull(d=0.5, f=1900):
    t = tt(d); f0 = f * (1 + 0.25 * np.sin(np.pi * t / d)) * (1 - 0.3 * t / d)
    s = np.sin(2 * np.pi * np.cumsum(f0) / SR) + 0.4 * np.sin(4 * np.pi * np.cumsum(f0) / SR)
    return bp(s * (0.6 + 0.4 * np.sin(2 * np.pi * 22 * t)), 800, 6000) * env(len(t), 0.02, 0.15)
def gulls(t0, n=3, g=0.15):
    for k in range(n): put(sfx, gull(0.35 + 0.25 * rng.random(), 1600 + 700 * rng.random()), t0 + k * (0.22 + 0.2 * rng.random()), g)
def seal_honk(d=0.35, f=380):
    t = tt(d); s = sweep(f * 1.1, f * 0.8, d, "saw"); return bp(s, 200, 1800) * env(len(t), 0.02, 0.1) * (0.7 + 0.3 * np.sin(2 * np.pi * 30 * t))
def thunder(d=3.0):
    t = tt(d); c = hp(noise(d), 800) * np.exp(-t * 18); r = lp(noise(d), 180) * np.exp(-t * 1.1) * (1 + 0.5 * np.sin(2 * np.pi * 3 * t))
    return 0.6 * c + 1.4 * r
def whoosh(d=0.35, lo=300, hi=4000):
    w = bp(noise(d), lo, hi); return w * np.sin(np.linspace(0, np.pi, len(w))) ** 2
def thud(d=0.3, f=80):
    t = tt(d); return np.sin(2 * np.pi * f * t * (1 - 0.4 * t)) * np.exp(-t * 14) + 0.3 * lp(noise(d), 500) * np.exp(-t * 25)
def knock(f=220):
    t = tt(0.12); return (np.sin(2 * np.pi * f * t) + 0.5 * bp(noise(0.12), 400, 2500)) * np.exp(-t * 40)
def tick(f=1800):
    t = tt(0.08); return (bp(noise(0.08), 2000, 7000) + 0.6 * np.sin(2 * np.pi * f * t)) * np.exp(-t * 90)
def chime(f=1760, d=1.0):
    t = tt(d); return (np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 8)) * np.exp(-t * 4)
def scratch(d=0.45):
    ph = np.linspace(0, 1, int(d * SR)); s = bp(noise(d), 300, 4000) * np.sin(np.pi * ph)
    s += 0.5 * np.sin(2 * np.pi * np.cumsum(np.interp(ph, [0, 0.35, 1], [180, 700, 90])) / SR) * np.sin(np.pi * ph); return s
def boing(f=300):
    t = tt(0.35); return np.sin(2 * np.pi * np.cumsum(f * (1 + 0.6 * np.exp(-t * 12) * np.sin(2 * np.pi * 14 * t))) / SR) * np.exp(-t * 7)
def pop():
    t = tt(0.06); return (np.sin(2 * np.pi * np.cumsum(np.linspace(900, 300, len(t))) / SR) + 0.3 * bp(noise(0.06), 1500, 6000)) * np.exp(-t * 60)
def bell(f=196, d=4.0):
    t = tt(d); return sum(a * np.sin(2 * np.pi * f * h * t) * np.exp(-t * (0.7 + h * 0.5)) for h, a in [(1, 1), (2.0, 0.5), (2.4, 0.4), (3.0, 0.3), (4.2, 0.2)])
def splash(d=0.8):
    t = tt(d); return bp(noise(d), 300, 7000) * np.exp(-t * 5) * np.minimum(1, t / 0.01) + 0.4 * lp(noise(d), 400) * np.exp(-t * 7)
def click_train(n=8, f=4000):
    out = np.zeros(int(0.5 * SR))
    for k in range(n): i = int((0.02 + 0.05 * k + 0.01 * rng.random()) * SR); c = bp(noise(0.006), f * 0.6, min(f * 1.8, 20000)); out[i:i + len(c)] += c
    return out
def neigh(d=1.2):
    t = tt(d); f = np.interp(t, [0, 0.15, 0.9, d], [700, 1100, 650, 300]) * (1 + 0.08 * np.sin(2 * np.pi * 22 * t))
    s = sweep(1, 1, d) * 0; s = 2 * ((np.cumsum(f) / SR) % 1) - 1
    return bp(s, 400, 3500) * env(len(t), 0.05, 0.3) * (0.7 + 0.3 * np.sin(2 * np.pi * 18 * t))
def clop(): t = tt(0.07); return (np.sin(2 * np.pi * 700 * t) + bp(noise(0.07), 800, 3000)) * np.exp(-t * 70)
def clap(): t = tt(0.06); return bp(noise(0.06), 900, 5000) * np.exp(-t * 70)
def crackle(d):
    out = lp(noise(d), 300) * 0.15
    for k in range(int(d * 18)): i = int(rng.random() * (len(out) - 2000)); c = bp(noise(0.01), 1500, 9000) * np.exp(-tt(0.01) * 400); out[i:i + len(c)] += c * (0.4 + rng.random())
    return out
def footsteps_sand(t0, t1, rate=4.5, g=0.12):
    t = t0
    while t < t1: put(sfx, bp(noise(0.09), 400, 3000) * np.exp(-tt(0.09) * 40), t, g * (0.7 + 0.3 * rng.random())); t += 1 / rate


def buzzer(d=0.45, f=150):
    t = tt(d); s = 2 * ((f * t) % 1) - 1 + 0.5 * (2 * ((f * 1.5 * t) % 1) - 1); return lp(s, 3000) * env(len(t), 0.005, 0.05)
def trombone(f, d=0.45, bend=0.0):
    t = tt(d); fr = f * (1 + 0.012 * np.sin(2 * np.pi * 5 * t)) * (1 - bend * t / d)
    s = 2 * ((np.cumsum(fr) / SR) % 1) - 1; return lp(s, 1600) * env(len(t), 0.03, 0.12)
# ---------------- more building blocks ----------------
def horn(d=2.2, f=88):
    t = tt(d); s = sum((2 * ((f * k * t) % 1) - 1) / k for k in (1, 2, 3)) + 0.6 * sum((2 * ((f * 1.26 * k * t) % 1) - 1) / k for k in (1, 2))
    return lp(s, 900) * env(len(t), 0.12, 0.5)
def crunch(d=1.4):
    t = tt(d); m = bp(noise(d), 200, 4000) * np.exp(-t * 3) * (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 23 * t)))
    groan = sweep(120, 55, d, "saw") * np.exp(-t * 1.5)
    return 0.9 * m + 0.6 * lp(groan, 600)
def boom(d=3.0):
    t = tt(d); return 1.6 * lp(noise(d), 150) * np.exp(-t * 1.3) + 0.8 * bp(noise(d), 300, 3000) * np.exp(-t * 4) + np.sin(2 * np.pi * 38 * t) * np.exp(-t * 2.0)
def bubbles(d=1.5, n=14):
    out = np.zeros(int(d * SR))
    for k in range(n):
        f = 500 + 900 * rng.random(); b = sweep(f, f * 1.8, 0.06) * np.exp(-tt(0.06) * 50); i = int(rng.random() * (len(out) - len(b))); out[i:i + len(b)] += b * (0.5 + 0.5 * rng.random())
    return out
def bonk():
    t = tt(0.5); return np.sin(2 * np.pi * np.cumsum(np.interp(t, [0, 0.5], [420, 260])) / SR) * np.exp(-t * 9) + 0.5 * thud(0.5, 70)
def coo(d=0.5):
    t = tt(d); f = 520 * (1 + 0.15 * np.sin(np.pi * t / d)); return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(t), 0.05, 0.2) * 0.6
def steps_wood(t0, t1, rate=6.0, g=0.18):
    t = t0
    while t < t1: put(sfx, knock(160 + 40 * rng.random()) * 0.8 + 0.0, t, g * (0.7 + 0.3 * rng.random())); t += 1 / rate
def thrum(d, f=9):
    t = tt(d); return lp(noise(d), 220) * (0.5 + 0.5 * np.sin(2 * np.pi * f * t)) ** 2
def sparkle(t0, g=0.22):
    for k, f0 in enumerate([2093, 2637, 3136, 4186]): put(sfx, chime(f0, 0.8), t0 + k * 0.05, g)
D3 = 146.83; st = lambda n: D3 * 2 ** (n / 12)
def piano(f, d=1.6, vel=1.0):
    t = tt(d); s = sum(np.sin(2 * np.pi * f * h * t) / h ** 1.5 * np.exp(-t * (1.6 + 1.2 * h)) for h in range(1, 7))
    return s * np.minimum(1, t / 0.004) * vel
def pad(fs, d, a=0.6, r=0.8):
    t = tt(d); s = 0
    for f in fs:
        for det in (-0.004, 0.0, 0.005): s = s + (2 * ((f * (1 + det) * t) % 1) - 1)
    return lp(s / (3 * len(fs)), 1400) * env(len(t), a, r)
def strings(fs, d, trem=0.0):
    t = tt(d); s = sum(np.sin(2 * np.pi * f * t + 0.3 * np.sin(2 * np.pi * 5.5 * t)) + 0.3 * np.sin(4 * np.pi * f * t) for f in fs) / len(fs)
    if trem: s *= 0.6 + 0.4 * np.sin(2 * np.pi * trem * t)
    return s * env(len(t), 0.25, 0.5)
def guitar(f, d=0.7):
    t = tt(d); return sum(np.sin(2 * np.pi * f * h * t) / h ** 1.2 * np.exp(-t * (3 + 2.5 * h)) for h in range(1, 7))
def taiko(): t = tt(0.6); return np.sin(2 * np.pi * 55 * t * (1 - 0.3 * t)) * np.exp(-t * 7) + 0.3 * lp(noise(0.6), 300) * np.exp(-t * 12)

# chords as semitones above D3
Dm, Bb, F, C, Gm, A = [0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5], [5, 8, 12], [-5, -1, 2]
DM, G_, Bm, AM = [0, 4, 7], [5, 9, 12], [-3, 0, 4], [-5, -1, 2]
def section(a, b, bpm, chords, style, g=1.0, beats_per_chord=4):
    beat = 60 / bpm; t = T(a); i = 0
    while t < T(b) - 0.05:
        ch = chords[(i // beats_per_chord) % len(chords)]; pos = i % beats_per_chord
        if pos == 0:
            dch = min(beat * beats_per_chord, T(b) - t)
            if style in ("arp", "calm", "major", "tick"): put(mus, pad([st(n - 12) for n in ch], dch + 0.4), t, 0.22 * g)
            if style in ("major",): put(mus, strings([st(n) for n in ch], dch + 0.3), t, 0.16 * g)
            if style == "storm": put(mus, strings([st(n - 12) for n in ch] + [st(ch[0])], dch, trem=12), t, 0.35 * g)
            if style == "night": put(mus, strings([st(n - 12) for n in ch], dch + 0.4), t, 0.3 * g)
            put(mus, piano(st(ch[0] - 12), 2.5, 0.8), t, 0.3 * g if style not in ("waltz", "night") else 0.0)
        if style in ("arp", "major"):
            for k in range(2):
                n = ch[[0, 1, 2, 1][(pos * 2 + k) % 4]] + 12 * ((pos + k) % 2)
                put(mus, piano(st(n), 1.4, 0.8 if k == 0 else 0.55), t + k * beat / 2, 0.2 * g)
        if style in ("calm", "night") and pos in (0, 2): put(mus, piano(st(ch[pos // 2 + 1] + 12), 2.2, 0.6), t, 0.2 * g)
        if style == "storm" and pos in (0, 2, 3): put(mus, taiko(), t + (beat / 2 if pos == 3 else 0), 0.5 * g)
        if style == "waltz":
            if pos == 0: put(mus, guitar(st(ch[0] - 12)), t, 0.4 * g)
            else: [put(mus, guitar(st(n)), t + 0.01 * j, 0.18 * g) for j, n in enumerate(ch)]
        t += beat; i += 1


# ---------------- spotlight-short helpers ----------------
def cricket(t0, n=3, g=0.12):
    for k in range(n):
        t = tt(0.09); c = np.sin(2 * np.pi * 4300 * t) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 60 * t))) * env(len(t), 0.005, 0.02)
        put(sfx, c, t0 + k * 0.32, g); put(sfx, c, t0 + k * 0.32 + 0.12, g * 0.8)
def rewind(d=0.7):
    t = tt(d); f = np.interp(t, [0, d], [300, 2400]); s = 2 * ((np.cumsum(f * (1 + 0.3 * np.sign(np.sin(2 * np.pi * 26 * t)))) / SR) % 1) - 1
    return bp(s, 400, 5000) * env(len(t), 0.02, 0.1) * 0.6
def clunk():
    t = tt(0.6); return 0.9 * thud(0.6, 60) + 0.6 * bp(noise(0.6), 1500, 6000) * np.exp(-t * 60) + 0.4 * lp(noise(0.6), 200) * np.exp(-t * 4)
def splat():
    t = tt(0.3); return lp(noise(0.3), 1800) * np.exp(-t * 22) + 0.5 * np.sin(2 * np.pi * 140 * t) * np.exp(-t * 30)
def soft_steps(t0, t1, rate=3.2, g=0.14):
    t = t0
    while t < t1: put(sfx, lp(noise(0.08), 900) * np.exp(-tt(0.08) * 45), t, g * (0.7 + 0.3 * rng.random())); t += 1 / rate

# ---------------- beds: bedroom (room tone + clock), classroom murmur, dark hall ----------------
def bed_span(a, b, kind, g):
    if kind == "night": src = lp(noise(DUR), 180) * 0.5
    elif kind == "class": src = bp(noise(DUR), 250, 1100) * (0.55 + 0.45 * np.abs(np.sin(2 * np.pi * np.arange(N) / SR * 0.9))) * 0.8 + lp(noise(DUR), 150) * 0.3
    else: src = lp(noise(DUR), 120) * 0.8
    return src * span(a, b) * g
S = {k: v for k, v in [("trip", W["almost"] - 6), ("cornell", W["in2"] - 4), ("spot", W["called"] - 6), ("end", W["and16"] - 6)]}
bed += bed_span(0, S["trip"], "night", 0.06) + bed_span(S["end"], BLACK, "night", 0.06)
bed += bed_span(S["trip"], S["spot"], "class", 0.07) + bed_span(S["spot"], S["end"], "hall", 0.08)
for a, b in [(0, S["trip"]), (S["end"], BLACK)]:
    t = T(a) + 0.2
    while t < T(b) - 0.1: put(sfx, tick(2400), t, 0.07); t += 1.0

# ---------------- events ----------------
put(sfx, pop(), T(W["embarrassing"] - 6), 0.35)
put(sfx, rewind(0.7), T(W["replaying"] - 6), 0.3)
for f0 in (W["replaying"] - 4 + 18, W["replaying"] - 4 + 58): put(sfx, bonk(), T(f0), 0.25)
tf = W["nobody"] - 6
put(sfx, whoosh(0.25, 400, 3000), T(tf - 6), 0.3); put(sfx, mix(thud(0.4, 70), bonk() * 0.6), T(tf), 0.8); put(sfx, crunch(0.5) * 0.3, T(tf), 0.4)
cricket(T(W["noticed0"]) + 0.15, 3, 0.1)
put(sfx, whoosh(0.5, 300, 6000), T(W["in2"] - 9), 0.45); put(sfx, chime(1568, 1.2), T(W["in2"] - 6), 0.2)
put(sfx, mix(piano(st(-12), 2.0), piano(st(-11), 2.0) * 0.8), T(W["cruel"] - 1), 0.5)
put(sfx, whoosh(0.35, 400, 4000), T(W["tshirt"] - 4), 0.3)
sparkle(T(W["cheesy"] - 2), 0.3)
put(sfx, boing(260), T(W["face"] - 2), 0.4)
put(sfx, knock(180), T(W["then"] - 4), 0.2); soft_steps(T(W["walk"]), T(W["walk"] + 30), 3.4, 0.16)
put(sfx, pop(), T(W["how"] - 2), 0.4)
for k in range(3): put(sfx, tick(1200), T(W["noticed5"]) + k * 0.35, 0.12)
for k, i in enumerate([0, 2, 4, 6, 8]): put(sfx, pop(), T(W["half"] - 2 + (i % 3) * 2) + k * 0.03, 0.3)
put(sfx, scratch(0.5), T(W["real"] - 3), 0.7)
for k in range(3): put(sfx, mix(pop(), whoosh(0.2, 600, 4000) * 0.5), T(W["fewer"] - 2) + k * 0.06, 0.3)
put(sfx, chime(2093, 1.0), T(W["four"] - 4), 0.25)
put(sfx, boing(340), T(W["hair"] - 2), 0.3)
put(sfx, trombone(220, 0.35, 0.25), T(W["voice"] - 2), 0.25)
put(sfx, splat(), T(W["shirt12"] - 2), 0.4)
put(sfx, clunk(), T(S["spot"]), 0.7)
for k in range(8): put(sfx, clunk(), T(W["but"] + k * 3), 0.35 * (1 - 0.06 * k))
for k in range(8): put(sfx, pop(), T(W["but"] + k * 3 + 4), 0.15)
put(sfx, pop(), T(W["is"] - 2), 0.5); put(sfx, whoosh(0.4, 500, 5000), T(W["is"] - 2), 0.3)
put(sfx, chime(1760, 1.6), T(W["you"]), 0.2)

section(0, S["trip"] - 2, 72, [Dm, Bb, Gm, A], "night", 0.8)
section(S["trip"], W["in2"] - 6, 72, [Dm, Bb], "night", 0.5)
section(W["in2"] - 4, W["real"] - 4, 116, [DM, Bm, G_, AM], "arp", 0.8)
section(W["because"] - 6, S["spot"] - 2, 120, [DM, G_, AM, DM], "arp", 0.7)
section(S["spot"], S["end"] - 2, 66, [Dm, Bb, F, C], "night", 0.9)
section(S["end"], BLACK, 80, [DM, G_, DM, AM], "calm", 0.8)
for a, b in [(W["real"] - 4, W["because"] - 6)]:
    m = np.ones(N); i, j = int(T(a) * SR), int(T(b) * SR); m[i:j] = 0; m = smoothbox(m, int(0.06 * SR)); mus *= m
fe = np.ones(N); i0, i1 = int(T(BLACK - 30) * SR), int(T(BLACK) * SR); fe[i0:i1] = np.linspace(1, 0, i1 - i0); fe[i1:] = 0
mus *= fe; sfx *= fe; bed *= fe

# ---------------- mix: voice untouched; music ducks under words; standard mix: music +3 dB, SFX -6 dB ----------------
_, v = wavfile.read("../voice/voice.wav"); v = v.astype(np.float64) / 32768
if v.ndim > 1: v = v.mean(1)
v = np.pad(v, (0, max(0, N - len(v))))[:N]
words = json.load(open("../voice/words.json"))
duck = np.ones(N)
for w_ in words:
    i, j = int((w_["s"] - 0.04) * SR), int((w_["e"] + 0.06) * SR)
    duck[max(0, i):min(N, j)] = 0.5
duck = smoothbox(duck, int(0.06 * SR))
mus /= max(1e-9, np.abs(mus).max()); sfx_all = sfx + bed; sfx_all /= max(1e-9, np.abs(sfx_all).max())
mix = v * 1.0 + mus * duck * 0.3 * 1.41 + sfx_all * duck ** 0.5 * 0.6 * 0.5
mix[-int(0.05 * SR):] *= np.linspace(1, 0, int(0.05 * SR))
mix /= max(1e-9, np.abs(mix).max()) / 0.9
wavfile.write("mix_raw.wav", SR, (mix * 32767).astype(np.int16))
for name, x in [("sfx", sfx_all), ("music", mus)]:
    wavfile.write(f"stem_{name}.wav", SR, (x / max(1e-9, np.abs(x).max()) * 0.9 * 32767).astype(np.int16))
subprocess.run([FF, "-y", "-loglevel", "error", "-i", "mix_raw.wav", "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-ar", str(SR), "-t", str(DUR), "mix.wav"], check=True)
print("mix.wav", DUR, "s")
