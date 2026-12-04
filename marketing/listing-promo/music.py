import json, sys, wave
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

SR = 44100
DUR = 20.0
BPM = 120
BEAT = 60 / BPM
S16 = BEAT / 4
CUTS = [4.0, 8.0, 11.5, 15.0]
FINAL = 18.5
BADGE = 16.85
N = int(SR * DUR)
rng = np.random.default_rng(7)

def buf():
    return np.zeros(N)

def mtof(m):
    return 440.0 * 2 ** ((m - 69) / 12)

def lp(x, f, order=2):
    return sosfilt(butter(order, f, 'low', fs=SR, output='sos'), x)

def hp(x, f, order=2):
    return sosfilt(butter(order, f, 'high', fs=SR, output='sos'), x)

def bp(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo, hi], 'band', fs=SR, output='sos'), x)

def place(dst, sig, t, gain=1.0):
    i = int(t * SR)
    if i >= N:
        return
    j = min(N, i + len(sig))
    dst[i:j] += sig[: j - i] * gain

def env(n, a, d, s=0.0, r=0.0, hold=None):
    t = np.arange(n) / SR
    e = np.where(t < a, t / max(a, 1e-4), s + (1 - s) * np.exp(-(t - a) / max(d, 1e-4)))
    if hold is not None and r > 0:
        e = e * np.clip(1 - (t - hold) / r, 0, 1) ** 1.5
    return e

def saw(f, n, detune_cents=(0,)):
    t = np.arange(n) / SR
    out = np.zeros(n)
    for c in detune_cents:
        ff = f * 2 ** (c / 1200)
        ph = rng.random()
        out += 2 * ((ff * t + ph) % 1) - 1
    return out / len(detune_cents)

def tri(f, n):
    t = np.arange(n) / SR
    return 2 * np.abs(2 * ((f * t) % 1) - 1) - 1

def sine(f, n):
    return np.sin(2 * np.pi * f * np.arange(n) / SR)

CHORDS = {
    'D':  {'root': 38, 'pad': [62, 66, 69, 74], 'arp': [74, 78, 81, 86]},
    'A':  {'root': 33, 'pad': [61, 64, 69, 73], 'arp': [73, 76, 81, 85]},
    'Bm': {'root': 35, 'pad': [62, 66, 71, 74], 'arp': [74, 78, 83, 86]},
    'G':  {'root': 31, 'pad': [62, 67, 71, 74], 'arp': [74, 79, 83, 86]},
}
PROG = ['D', 'A', 'Bm', 'G']
BAR = BEAT * 4

def chord_at(t):
    if t >= FINAL:
        return CHORDS['D']
    return CHORDS[PROG[int(t // BAR) % 4]]

def kick():
    n = int(.45 * SR); t = np.arange(n) / SR
    f = 45 + 110 * np.exp(-t / .035)
    ph = 2 * np.pi * np.cumsum(f) / SR
    click = hp(rng.standard_normal(n), 3000) * np.exp(-t / .004) * .25
    return (np.sin(ph) * np.exp(-t / .16) + click)

def hat(open_=False):
    n = int((.22 if open_ else .06) * SR); t = np.arange(n) / SR
    return hp(rng.standard_normal(n), 7500) * np.exp(-t / (.07 if open_ else .014))

def clap():
    n = int(.3 * SR); t = np.arange(n) / SR
    noise = bp(rng.standard_normal(n), 900, 3500)
    e = np.exp(-t / .09)
    for off in (.0, .011, .022):
        e = e + np.exp(-np.clip(t - off, 0, None) / .006) * (t >= off) * .7
    return noise * e * .5

def snare_roll_hit():
    n = int(.12 * SR); t = np.arange(n) / SR
    return (bp(rng.standard_normal(n), 1200, 6000) * .7 + sine(190, n) * .4) * np.exp(-t / .045)

def impact(big=False):
    dur = 2.2 if big else 1.2
    n = int(dur * SR); t = np.arange(n) / SR
    f = 32 + 60 * np.exp(-t / .08)
    boom = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / (.7 if big else .35))
    crash = hp(rng.standard_normal(n), 4000) * np.exp(-t / (.9 if big else .35)) * .35
    return boom + crash

def whoosh(length=.6, peak=.45):
    n = int(length * SR); t = np.arange(n) / SR
    noise = rng.standard_normal(n + 4000)
    pk = peak / length
    out = np.zeros(n)
    blocks = 30
    for k in range(blocks):
        a, b = k * n // blocks, (k + 1) * n // blocks
        x = a / n
        fc = 400 + 5500 * (x / pk) ** 1.5 if x < pk else 5900 * (1 - (x - pk) / (1 - pk)) + 400
        seg = bp(noise[a:b + 4000], fc * .6, min(fc * 1.7, 18000))[4000:]
        out[a:b] = seg[: b - a]
    e = np.where(t / length < pk, (t / length / pk) ** 2.2, np.exp(-(t / length - pk) * 12))
    return out * e

def riser(length):
    n = int(length * SR); t = np.arange(n) / SR
    f = 200 * 2 ** (3 * t / length)
    s = saw(1, n) * 0
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * .25 + hp(rng.standard_normal(n), 2000) * .5
    return s * (t / length) ** 2

def chime(m):
    n = int(1.6 * SR); t = np.arange(n) / SR
    f = mtof(m)
    s = sine(f, n) + .45 * sine(f * 2.01, n) * np.exp(-t / .25) + .2 * sine(f * 3.98, n) * np.exp(-t / .12)
    return s * np.exp(-t / .55) * np.minimum(1, t / .003)

def reverb(x, seconds=1.4, seed=1):
    r = np.random.default_rng(seed)
    n = int(seconds * SR); t = np.arange(n) / SR
    ir = r.standard_normal(n) * np.exp(-t / (seconds / 5))
    ir = lp(ir, 6000)
    ir /= np.sqrt(np.sum(ir ** 2))
    return fftconvolve(x, ir)[:N]

def delay(x, dt, fb=.35, taps=4):
    out = x.copy(); d = int(dt * SR)
    g = 1.0
    for k in range(1, taps + 1):
        g *= fb
        out[d * k:] += x[: N - d * k] * g
    return out

drums, bass, pad, arp, fx, sparkle = buf(), buf(), buf(), buf(), buf(), buf()

DRUM_ON = 1.0
BUILD = (14.0, 15.0)
K = kick()
for i in range(int(DUR / BEAT)):
    t = i * BEAT
    if t < DRUM_ON or t >= FINAL:
        continue
    if BUILD[0] + .5 <= t < BUILD[1]:
        continue
    if 8.0 <= t < 11.5 and i % 2 == 1:
        place(drums, K, t, .55)
    else:
        place(drums, K, t, .95)
    if i % 2 == 1 and not (BUILD[0] <= t < BUILD[1]):
        place(drums, clap(), t, .55)
    place(drums, hat(open_=(i % 4 == 3)), t + BEAT / 2, .22 if i % 4 == 3 else .28)
    for q in (1, 3):
        place(drums, hat(), t + q * S16, .1)

roll_n = 16
for k in range(roll_n):
    tt = BUILD[0] + k * (BUILD[1] - BUILD[0]) / roll_n
    place(drums, snare_roll_hit(), tt, .15 + .45 * k / roll_n)

for i in range(int(DUR / (BEAT / 2))):
    t = i * BEAT / 2
    if t < DRUM_ON or t >= FINAL or BUILD[0] + .5 <= t < BUILD[1]:
        continue
    c = chord_at(t)
    m = c['root'] + (12 if i % 4 == 3 else 0)
    n = int(BEAT / 2 * SR * .92)
    s = saw(mtof(m), n, (-6, 6)) * .6 + sine(mtof(m), n) * .7
    place(bass, s * env(n, .004, .12, .55, .03, hold=n / SR - .03), t)
bass = lp(bass, 900)

bar_starts = np.arange(0, DUR, BAR)
for b0 in bar_starts:
    if b0 >= FINAL:
        break
    c = chord_at(b0 + .01)
    length = min(BAR, FINAL - b0)
    n = int(length * SR)
    s = sum(saw(mtof(m), n, (-12, -5, 0, 5, 12)) for m in c['pad'])
    place(pad, s * env(n, .25, 5, 1.0, .25, hold=length - .25), b0)
fn = int((DUR - FINAL) * SR)
fs = sum(saw(mtof(m), fn, (-12, -5, 0, 5, 12)) for m in CHORDS['D']['pad'] + [50])
place(pad, fs * env(fn, .02, .9, .35, .6, hold=(DUR - FINAL) - .6), FINAL, 1.2)
cut = np.ones(N)
tt = np.arange(N) / SR
pad_lp = lp(pad, 1400) * np.clip(.35 + .65 * tt / 1.0, 0, 1)
pad = pad_lp

ARP_PATTERN = [0, 1, 2, 3, 2, 1, 2, 3]
for i in range(int(DUR / S16)):
    t = i * S16
    if t < 4.0 or t >= FINAL or BUILD[0] + .5 <= t < BUILD[1]:
        continue
    c = chord_at(t)
    m = c['arp'][ARP_PATTERN[i % 8]]
    n = int(.18 * SR)
    s = (tri(mtof(m), n) * .7 + saw(mtof(m), n) * .3) * env(n, .002, .06)
    place(arp, s, t, .9 if i % 4 == 0 else .6)
arp = delay(lp(arp, 4200), S16 * 3, .38)

place(fx, riser(.95), .05, .7)
place(fx, impact(), 1.0, .9)
for c in CUTS:
    place(fx, whoosh(.65, .42), c - .42, .8)
    place(fx, impact(big=(c == 15.0)), c, .7 if c != 15.0 else 1.0)
place(fx, riser(.95), FINAL - .95, .6)
place(fx, impact(big=True), FINAL, 1.1)
place(fx, whoosh(.65, .42), FINAL - .42, .7)
for k, m in enumerate([86, 90, 93, 98]):
    place(sparkle, chime(m), BADGE + k * .06, .35)
place(sparkle, chime(86), 0.18, .4)
place(sparkle, chime(93), 0.24, .3)

def stereo(x, width_seed, wet, seconds=1.4):
    r = reverb(x, seconds, width_seed)
    r2 = reverb(x, seconds, width_seed + 100)
    return np.stack([x + r * wet, x + r2 * wet])

mix = (
    stereo(drums * .9, 1, .08, .8)
    + stereo(bass * .55, 2, .0)
    + stereo(pad * .16, 3, .45, 2.2)
    + stereo(arp * .20, 4, .35, 1.6)
    + stereo(fx * .5, 5, .25, 1.8)
    + stereo(sparkle * .35, 6, .5, 2.0)
)

sc = np.ones(N)
kick_times = [i * BEAT for i in range(int(DUR / BEAT)) if DRUM_ON <= i * BEAT < FINAL and not (BUILD[0] + .5 <= i * BEAT < BUILD[1])]
for kt in kick_times:
    i = int(kt * SR); n = int(.3 * SR); t = np.arange(n) / SR
    j = min(N, i + n)
    sc[i:j] = np.minimum(sc[i:j], (1 - .35 * np.exp(-t / .09))[: j - i])

mix[:, :] = mix * sc
fade_in = np.clip(tt / .05, 0, 1)
fade_out = np.clip((DUR - tt) / .9, 0, 1) ** 1.5
mix *= fade_in * fade_out
mix = np.tanh(mix * 1.1) / np.tanh(1.1)
mix /= np.max(np.abs(mix)) * 1.12

pcm = (mix.T * 32767).astype(np.int16)
with wave.open(sys.argv[1] if len(sys.argv) > 1 else 'music.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes(pcm.tobytes())
print('wrote', pcm.shape)
