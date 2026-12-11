#!/usr/bin/env python3
"""Badminton: Rivals — realistic SFX synthesiser. SFX only, never music.
python3 tools/sfx_badminton.py [out=public/sfx] [--wav]      (default: mono .mp3 for the game + index.json)

Direction (user feedback, round 2):
- Dry, tight, short: real string-bed 'pock' (crisp, no drum/folk-percussion body), no long tails.
- No synthesiser tones anywhere (no sine 'booms', no oscillator whines): every layer is filtered noise
  or a physically modelled impact (contact pulse → material resonances), like Foley / film recordings.
- Mixed by hierarchy, baked into the files: racket hits lead; feet, jump and steps sit far underneath;
  skills never louder than a smash. The engine plays every file at gain 1.

Method: impact = half-sine contact pulse (harder → shorter → brighter) into damped modes, plus band-passed
noise transients. Air = noise through a moving band-pass. Squeak = stick-slip harmonic friction (a real
physical oscillation, kept soft and low). Small tight room (RT60 ≈ 0.45 s, low wet) baked in.
"""
import argparse, json, os, subprocess, tempfile, zlib
import numpy as np
from scipy import signal
from scipy.io import wavfile

SR = 48000
ap = argparse.ArgumentParser()
ap.add_argument('out', nargs='?', default='public/sfx')
ap.add_argument('--wav', action='store_true', help='write stereo-free mono WAV instead of MP3 (for auditioning)')
args = ap.parse_args()

# ---------- helpers ----------
def n_(d): return int(round(d * SR))
def lerp(a, b, f): return a + (b - a) * f
def lp(x, fc, o=2): return signal.sosfilt(signal.butter(o, min(fc, SR * 0.45), 'low', fs=SR, output='sos'), x)
def hp(x, fc, o=2): return signal.sosfilt(signal.butter(o, fc, 'high', fs=SR, output='sos'), x)
def bp(x, f1, f2, o=2): return signal.sosfilt(signal.butter(o, [f1, min(f2, SR * 0.45)], 'bandpass', fs=SR, output='sos'), x)
def dec(n, tau): return np.exp(-np.arange(n) / (tau * SR))
def pad(x, n): return np.pad(x, (0, max(0, n - len(x))))[:n]
def add(dst, src, at):
    s = max(0, n_(at)); e = min(len(dst), s + len(src))
    if e > s: dst[s:e] += src[:e - s]
    return dst
def lfn(n, rng, rate):
    k = max(2, int(n / SR * rate) + 2); return np.interp(np.linspace(0, k - 1, n), np.arange(k), rng.uniform(-1, 1, k))
def noise(n, rng): return rng.standard_normal(n)
def S(*xs):  # sum layers of different lengths
    n = max(len(x) for x in xs); return sum(pad(x, n) for x in xs)
def burst(rng, d, f1, f2, tau, g=1.0):   # band-passed noise transient
    m = n_(d); return bp(noise(m, rng), f1, f2) * dec(m, tau) * g
def thud(rng, d, fc, tau, g=1.0):         # low body made of noise, not a sine
    m = n_(d); return lp(lp(noise(m, rng), fc), fc) * dec(m, tau) * g
def sweep_bp(x, path, q):
    n = len(x); out = np.zeros(n); blk = 192; zi = None
    for s in range(0, n, blk):
        fc = float(np.clip(path[min(s, n - 1)], 60, SR / 2.4)); bw = fc / q
        sos = signal.butter(2, [max(fc - bw / 2, 30), min(fc + bw / 2, SR / 2.3)], 'bandpass', fs=SR, output='sos')
        if zi is None: zi = signal.sosfilt_zi(sos) * 0
        out[s:s + blk], zi = signal.sosfilt(sos, x[s:s + blk], zi=zi)
    return out
def pulse(tc):
    m = max(3, n_(tc)); return np.sin(np.pi * np.arange(m) / m)
def modal(exc, freqs, taus, amps, dur, rng, detune=0.015):
    n = n_(dur); t = np.arange(n) / SR; ir = np.zeros(n)
    for f, tau, a in zip(freqs, taus, amps):
        f *= 1 + rng.uniform(-detune, detune)
        if f < SR / 2.2: ir += a * np.exp(-t / tau) * np.sin(2 * np.pi * f * t)
    r = min(n, n_(.012)); ir[-r:] *= np.linspace(1, 0, r)        # never cut a ring abruptly
    return signal.fftconvolve(exc, ir)[:n]
def norm(x): return x / (np.abs(x).max() + 1e-12)
def fade(x, a_ms=1, r_ms=8):
    x = x.copy(); a, r = n_(a_ms / 1000), n_(r_ms / 1000)
    if a: x[:a] *= np.linspace(0, 1, a)
    if r and len(x) > r: x[-r:] *= np.linspace(1, 0, r)
    return x
def env_ar(n, peak, rise, fall):
    p = np.linspace(0, 1, n); return np.where(p < peak, (p / peak) ** rise, ((1 - p) / (1 - peak)) ** fall)

# ---------- small, tight room (short tail by request) ----------
_IR = None
def room(x, wet=0.07):
    global _IR
    if _IR is None:
        rng = np.random.default_rng(5); rt = 0.45; n = n_(rt * 1.1); t = np.arange(n) / SR; nz = rng.standard_normal(n)
        tail = lp(nz, 350) * np.exp(-6.91 * t / (rt * 1.1)) * .8 + bp(nz, 350, 3500) * np.exp(-6.91 * t / rt) + hp(nz, 3500) * np.exp(-6.91 * t / (rt * .4)) * .5
        tail *= np.clip(t / 0.012, 0, 1); ir = np.zeros(n + n_(0.008)); ir[n_(0.008):] = tail
        for k in range(6): ir[n_(rng.uniform(0.003, 0.025))] += rng.uniform(-1, 1) * 4
        _IR = ir / (np.sqrt((ir ** 2).sum()) + 1e-9)
    w = signal.fftconvolve(hp(x, 150), _IR) * wet
    y = np.zeros(len(w)); y[:len(x)] += x; y += w
    env = np.abs(y); idx = np.nonzero(env > env.max() * 10 ** (-48 / 20))[0]   # trim at -48 dB: decisive ends
    y = y[:idx[-1] + 1] if len(idx) else y
    return fade(y, 0, 12)

# ---------- impacts ----------
def racket_hit(rng, f):
    """Real string-bed 'pock': crisp broadband crack + short high string ping. No low drum body."""
    d = 0.09; n = n_(d)
    tc = lerp(0.9e-3, 0.22e-3, f ** 0.8)
    exc = pulse(tc) * (0.3 + 0.7 * f)
    fs = lerp(2500, 3300, f) * (1 + rng.uniform(-.03, .03))
    ping = modal(exc, [fs, fs * 1.41, fs * 1.93, fs * 0.74], [.007, .005, .0035, .006], [1, .55, .3, .5], d, rng)
    crack = burst(rng, d, lerp(1200, 1800, f), lerp(5500, 11000, f), lerp(.0018, .0011, f), lerp(.5, 1.2, f))
    snap = burst(rng, d, 700, 1600, .0016, .45)                 # the 'p' of 'pock', very short
    x = ping * .55 + crack + snap
    x = hp(x, 450, 4)                                           # kill any drum-like low end
    if f < .3: x = lp(x, lerp(3800, 7000, f / .3))              # soft blocks are duller
    return fade(x, 0.3, 10)

def shuttle_floor(rng):
    out = np.zeros(n_(.16))
    for at, g in ((0, 1), (rng.uniform(.055, .075), .22)):
        e = pulse(.0005) * g
        tock = modal(e, [1500, 2350, 3400], [.0028, .002, .0014], [1, .55, .3], .03, rng, .05)
        add(out, hp(S(tock, burst(rng, .03, 1200, 6000, .0012, .35 * g)), 500, 4), at)
    return fade(out)

def net_hit(rng):
    d = .3; n = n_(d); x = burst(rng, d, 500, 2800, .012, 1.0)
    for _ in range(30):                                          # mesh rattle: noise grains
        at = abs(rng.normal(0, .045)); add(x, burst(rng, .01, 1800, 5000, .0015, rng.uniform(.1, .35) * np.exp(-at / .05)), at)
    x += thud(rng, d, 400, .015, .35)                            # net tape give
    return fade(hp(x, 180))

# ---------- air ----------
def swing(rng, heavy):
    d = lerp(.2, .32, heavy) * (1 + rng.uniform(-.06, .06)); n = n_(d); p = np.linspace(0, 1, n); pk = .74
    env = env_ar(n, pk, 2.6, 1.8)
    lo, hi = lerp(500, 800, heavy), lerp(2600, 3400, heavy)
    path = lo + (hi - lo) * np.where(p < pk, p / pk, 1 - (p - pk) / (1 - pk) * .7)
    x = sweep_bp(noise(n, rng), path, 1.0) + sweep_bp(noise(n, rng), path * 2, 1.6) * .3
    if heavy: x += sweep_bp(noise(n, rng), path * .5, .9) * env ** .3 * .6 * heavy     # tearing air
    return fade(x * env, 2, 10)

def shuttle_flyby(rng):
    d = .3; n = n_(d); p = np.linspace(0, 1, n); env = env_ar(n, .3, 1.5, 2.4)
    path = 2800 + 2500 * np.where(p < .3, p / .3, 1 - (p - .3) / .7 * .8)
    x = sweep_bp(noise(n, rng), path, 1.3) * env * (1 + .3 * np.sin(2 * np.pi * np.cumsum(60 + 80 * env) / SR))
    return fade(x, 2, 12)

# ---------- feet ----------
def squeak(rng, d, f0, f1, chatter):
    """Rubber sole stick-slip: soft, lower, rounded (feedback: was too loud/shrill)."""
    n = n_(d); p = np.linspace(0, 1, n); g = p * p * (3 - 2 * p)
    f = (f0 + (f1 - f0) * g) * (1 + .03 * lfn(n, rng, 18) + .02 * lp(noise(n, rng), 150) * 3)
    ph = 2 * np.pi * np.cumsum(f) / SR
    wave = sum((1 / k ** 1.9) * np.sin(k * ph + rng.uniform(0, 6)) for k in range(1, 6))
    rough = .8 + .2 * np.clip(lp(noise(n, rng), 250) * 5, -1, 1)
    env = np.minimum(1, p / .1) * np.minimum(1, (1 - p) / .2) * (1 - .35 * p)
    gate = np.ones(n); t0 = 0.0
    for _ in range(chatter):
        on, off = rng.uniform(.007, .012), rng.uniform(.004, .007); gate[n_(t0 + on):n_(t0 + on + off)] *= .15; t0 += on + off
    x = wave * rough * env * np.convolve(gate, np.ones(40) / 40, 'same')
    x = lp(x, 3200) + bp(noise(n, rng), 600, 3000) * env * .12     # muffled + a little rubber scuff
    return fade(x, 3, 25)

def step(rng, w):
    return S(thud(rng, .07, 220, .012, 1), burst(rng, .05, 900, 3500, .006, .3)) * w

def footsteps(rng):
    out = np.zeros(n_(.165 * 6 + .1))
    for i in range(6): add(out, step(rng, rng.uniform(.7, 1)), i * .165 + rng.uniform(0, .008))
    return fade(out)

def jump(rng):  # natural: sole push + soft cloth, no squeak
    out = np.zeros(n_(.2)); add(out, step(rng, 1.0), 0)
    m = n_(.12); add(out, bp(noise(m, rng), 500, 2500) * env_ar(m, .3, 1.5, 2) * .35, .01)
    return fade(out)

def land(rng):
    out = np.zeros(n_(.18))
    for k, at in enumerate((0, rng.uniform(.012, .02))): add(out, step(rng, 1.3 - .4 * k), at)
    return fade(out)

# ---------- heavy: racket knocked away ----------
def racket_knocked(rng):
    """Brutal string/frame impact with weight, racket ripped away, dull clatter on the mat."""
    d = 1.0; out = np.zeros(n_(d))
    add(out, racket_hit(rng, 1) * 1.3, 0)
    add(out, burst(rng, .08, 150, 1400, .014, 1.8), 0)            # frame flexing: thick, woody-carbon thwack
    add(out, thud(rng, .15, 160, .035, 3.0), 0)                    # weight
    add(out, burst(rng, .02, 2000, 9000, .002, .6), .002)
    m = n_(.25); add(out, sweep_bp(noise(m, rng), np.geomspace(1400, 500, m), 1.2) * env_ar(m, .2, 1.5, 2) * .35, .03)  # racket spinning off
    t = .42
    for k in range(4):                                             # carbon frame on rubber mat: dull, dry
        g = .7 * .55 ** k
        add(out, S(burst(rng, .05, 300, 2200, .007, g), thud(rng, .05, 300, .01, g * .8)), t)
        t += .13 * .75 ** k + rng.uniform(-.008, .008)
    return fade(out, 0.3, 20)

# ---------- skills: all noise / physical, no synth tones ----------
def wind_gust(rng):
    d = .9; n = n_(d); p = np.linspace(0, 1, n); env = np.minimum(1, (p / .25) ** 1.6) * (1 - p) ** 1.4
    x = sweep_bp(noise(n, rng), 550 + 350 * lfn(n, rng, 2.5), 1.5) + sweep_bp(noise(n, rng), 1600 + 600 * lfn(n, rng, 3), 2.2) * .45
    x += sweep_bp(noise(n, rng), 1200 + 700 * p, 9) * .3          # natural gap whistle, low Q
    return fade(x * env, 5, 30)

def wind_shot(rng):
    d = .5; n = n_(d); p = np.linspace(0, 1, n); env = env_ar(n, .2, 2, 1.8)
    out = sweep_bp(noise(n, rng), 400 + 1600 * np.where(p < .2, p / .2, 1 - (p - .2)), .8) * env * .9
    add(out, racket_hit(rng, .85), .08)
    return fade(out, 1, 20)

def fire_roar(rng, d):
    n = n_(d); x = lp(noise(n, rng), 650) * (.55 + .45 * lfn(n, rng, 11)) + bp(noise(n, rng), 700, 2200) * .22 * (.5 + .5 * lfn(n, rng, 15))
    k = rng.poisson(40 * d)
    for at in rng.uniform(0, d, k): add(x, burst(rng, .015, 2200, 7000, .0016, rng.uniform(.2, 1) ** 2 * 1.3), at)
    return x

def fire_ignite(rng):
    d = .8; n = n_(d); p = np.linspace(0, 1, n)
    fw = n_(.15); out = fire_roar(rng, d) * np.minimum(1, p / .1) * (1 - p) ** 1.6 * .8
    add(out, sweep_bp(noise(fw, rng), np.linspace(250, 3000, fw), .7) * np.sin(np.linspace(0, np.pi, fw)) ** .5 * .9, 0)
    add(out, thud(rng, .12, 160, .03, .7), .02)
    return fade(out, 1, 30)

def fire_shot(rng):
    d = .55; n = n_(d); env = env_ar(n, .12, 1.5, 1.6)
    out = fire_roar(rng, d) * env * .8 + sweep_bp(noise(n, rng), 300 + 1500 * env, .8) * env * .6
    add(out, racket_hit(rng, 1) * 1.1, 0); add(out, thud(rng, .12, 200, .025, .6), 0)
    return fade(out, 0.3, 20)

def glass(rng, f1, g, dur, ts):  # thin glass pane, physically inharmonic, short ring
    return modal(pulse(.0003) * g, [f1, f1 * 2.32, f1 * 4.25, f1 * 6.63], np.array([.16, .1, .06, .035]) * ts, [1, .55, .3, .15], dur, rng, .01)

def ice_freeze(rng):
    d = 1.1; out = np.zeros(n_(d))
    m = n_(.4); add(out, sweep_bp(noise(m, rng), np.linspace(2400, 700, m), .9) * np.linspace(0, 1, m) ** 2 * .35, 0)
    for _ in range(90):                                              # ice crackle forming: noise grains
        at = .4 * rng.random() ** .5; add(out, burst(rng, .008, 2500, 9000, .0008, rng.uniform(.1, .45)), at)
    add(out, glass(rng, rng.uniform(1300, 1450), .9, .6, 1), .4)    # the pane locking shut
    add(out, burst(rng, .02, 1500, 8000, .0015, .8), .4); add(out, thud(rng, .06, 500, .01, .5), .4)
    return fade(out, 1, 25)

def ice_shatter(rng):
    d = .75; out = np.zeros(n_(d))
    add(out, burst(rng, .05, 900, 12000, .005, 1.3), 0); add(out, thud(rng, .06, 450, .012, .6), 0)
    for _ in range(55):
        at = .45 * rng.random() ** 2; add(out, glass(rng, rng.uniform(2200, 5500), rng.uniform(.08, .4) * np.exp(-at / .25), .3, rng.uniform(.3, .6)), at)
    return fade(out, 0.5, 25)

def time_slow(rng):
    """Cinematic pressure drop: air sucked out, a deep body-felt thump, sound closing in. Noise only."""
    d = 1.1; out = np.zeros(n_(d))
    m = n_(.3); add(out, sweep_bp(noise(m, rng), np.geomspace(600, 4000, m), 1.1) * np.linspace(0, 1, m) ** 3 * .6, 0)
    add(out, thud(rng, .6, 90, .16, 2.6), .3)
    m = n_(.75); add(out, sweep_bp(noise(m, rng), np.geomspace(3500, 250, m), .8) * dec(m, .22) * .55, .3)
    return fade(out, 1, 40)

def flash(rng):
    out = np.zeros(n_(.36)); m = n_(.1)
    add(out, sweep_bp(noise(m, rng), np.geomspace(600, 5000, m), 1.1) * np.linspace(0, 1, m) ** 3, 0)
    add(out, S(burst(rng, .02, 1500, 10000, .0012, .9), thud(rng, .08, 220, .015, .8)), .1)
    m = n_(.2); add(out, sweep_bp(noise(m, rng), np.geomspace(3500, 800, m), 1) * dec(m, .05) * .5, .105)
    return fade(out)

def void_on(rng):
    d = 1.6; out = np.zeros(n_(d))
    m = n_(.45); add(out, sweep_bp(noise(m, rng), np.geomspace(300, 2500, m), .9) * np.linspace(0, 1, m) ** 3 * .7, 0)
    add(out, thud(rng, 1.1, 70, .3, 1.5), .45); add(out, thud(rng, .2, 300, .04, .6), .45)
    m = n_(1.1); add(out, lp(noise(m, rng), 140) * (.6 + .4 * lfn(m, rng, 2)) * dec(m, .35) * .9, .45)
    return fade(out, 1, 60)

def giant_racket(rng):
    d = .6; out = np.zeros(n_(d)); t = 0.0
    while t < .45:                                                   # carbon frame creaking under strain
        g = .25 + .6 * t / .45; add(out, burst(rng, .02, 300, 1500, .002, g), t); t += rng.uniform(.008, .022) * (1.2 - t)
    p = np.linspace(0, 1, n_(.5)); add(out, sweep_bp(noise(len(p), rng), 250 + 900 * p ** 1.5, 1) * p ** 2 * .5, 0)
    add(out, S(burst(rng, .06, 250, 1800, .01, .8), thud(rng, .08, 250, .02, .5)), .48)
    return fade(out)

def robot_on(rng):
    """Mechanical Foley: latch clacks, ratchet, pneumatic hiss. No motor tone."""
    d = .75; out = np.zeros(n_(d))
    for at, g in ((0, 1), (.04, .7)): add(out, S(modal(pulse(.0002) * g, [2100, 3700, 5200], [.004, .003, .002], [1, .5, .3], .02, rng, .03), burst(rng, .01, 2000, 9000, .0008, .5 * g)), at)
    for i in range(9): add(out, burst(rng, .012, 1800, 6000, .0012, .35 + .05 * i), .1 + i * .028)   # ratchet
    m = n_(.35); add(out, lp(hp(noise(m, rng), 2500), 8000) * env_ar(m, .1, 1, 2) * .14, .36)                     # pneumatic hiss
    add(out, S(burst(rng, .04, 400, 2500, .006, .8), thud(rng, .05, 300, .012, .5)), .7)                  # lock-in clunk
    return fade(out)

def stamina_surge(rng):
    d = .8; out = np.zeros(n_(d)); m = n_(.55); p = np.linspace(0, 1, m); s = noise(m, rng)
    breath = (bp(s, 550, 900) * .9 + bp(s, 1100, 1500) * .6 + bp(s, 2400, 3000) * .3) * p ** 1.6 * np.minimum(1, (1 - p) / .08)
    add(out, breath, 0)
    m = n_(.2); add(out, bp(noise(m, rng), 400, 1800) * env_ar(m, .15, 1, 2) * .5, .55)   # short sharp exhale
    return fade(out)

def illusion(rng):
    base = swing(rng, .5); out = np.zeros(len(base) + n_(.15)); add(out, base, 0)
    ghost = signal.resample(base, int(len(base) / 1.04)); add(out, ghost * .55, .07)
    m = n_(.45); add(out, sweep_bp(noise(m, rng), 3500 + 1500 * lfn(m, rng, 5), 4) * np.hanning(m) * .2, .02)
    return fade(out)

def applause(rng, d, people, swell=False):
    n = n_(d); out = np.zeros(n); p = np.linspace(0, 1, n)
    for _ in range(people):
        fc = rng.uniform(900, 2600); rate = rng.uniform(3.2, 5.8); t = rng.uniform(0, .3); g0 = rng.uniform(.3, 1) / (1 + rng.uniform(0, 3))
        while t < d - .05: add(out, burst(rng, .02, fc * .6, fc * 1.6, rng.uniform(.004, .008), g0), t); t += 1 / rate * rng.uniform(.85, 1.15)
    env = (np.minimum(1, (p / .25) ** 1.2) if swell else np.minimum(1, p / .1)) * np.where(p > .5, ((1 - p) / .5) ** 1.4, 1)
    return fade((out + bp(noise(n, rng), 200, 900) * (.5 + .5 * lfn(n, rng, 3)) * .2) * env, 10, 60)

def ui_tap(rng):  # fingertip on a firm plastic button: noise click, no tone
    return fade(S(burst(rng, .04, 1500, 7000, .0012, 1), burst(rng, .04, 300, 1200, .004, .5)))

# ---------- catalogue + MIX (dB relative to hit_hard; loudness-matched, then baked) ----------
# Hierarchy: hits lead → net/floor/air → skills under the smash → crowd → feet/jump/steps deep in the bed.
SOUNDS = [
    ('hit_hard',   lambda r: racket_hit(r, 1.0), 3,   0),
    ('hit_med',    lambda r: racket_hit(r, .55), 3,  -4),
    ('hit_soft',   lambda r: racket_hit(r, .12), 3, -10),
    ('serve',      lambda r: racket_hit(r, .08), 2, -12),
    ('knocked',    racket_knocked,              1,  -1),
    ('swing_heavy',lambda r: swing(r, 1),       2, -11),
    ('swing_light',lambda r: swing(r, 0),       2, -19),
    ('flyby',      shuttle_flyby,               2, -15),
    ('net',        net_hit,                     2, -11),
    ('floor',      shuttle_floor,               2, -13),
    ('sq_brake',   lambda r: squeak(r, r.uniform(.22, .3), r.uniform(950, 1100), r.uniform(800, 900), 3), 3, -24),
    ('sq_turn',    lambda r: squeak(r, r.uniform(.1, .14), r.uniform(850, 950), r.uniform(1050, 1250), 2), 3, -26),
    ('steps',      footsteps,                   2, -27),
    ('jump',       jump,                        2, -30),
    ('land',       land,                        2, -24),
    ('sk_wind',    wind_gust,                   1, -12),
    ('sk_windshot',wind_shot,                   1,  -2),
    ('sk_robot',   robot_on,                    1, -14),
    ('sk_flash',   flash,                       1, -10),
    ('sk_giant',   giant_racket,                1, -13),
    ('sk_stamina', stamina_surge,               1, -15),
    ('sk_fire',    fire_ignite,                 1, -10),
    ('sk_fireshot',fire_shot,                   1,   0),
    ('sk_illusion',illusion,                    1, -12),
    ('sk_slow',    time_slow,                   1,  -8),
    ('sk_freeze',  ice_freeze,                  1,  -9),
    ('sk_shatter', ice_shatter,                 1, -10),
    ('sk_void',    void_on,                     1,  -6),
    ('crowd',      lambda r: applause(r, 2.0, 70), 1, -20),
    ('crowd_big',  lambda r: applause(r, 3.2, 200, True), 1, -14),
    ('ui_tap',     ui_tap,                      1, -20),
]
HEADROOM_DB = -3.0   # hit_hard peaks here; everything else sits below by its mix offset

def loud(y):  # momentary loudness proxy: max 50 ms RMS after a 100 Hz high-pass (K-weight-ish)
    m = hp(y, 100); w = n_(.05)
    return np.sqrt(np.convolve(m * m, np.ones(w) / w, 'valid').max() + 1e-15) if len(m) > w else np.sqrt((m * m).mean())

os.makedirs(args.out, exist_ok=True)
renders = {sid: [room(norm(fn(np.random.default_rng(zlib.crc32(f'{sid}-{v}'.encode()))))) for v in range(1, nv + 1)]
           for sid, fn, nv, _ in SOUNDS}
ref = renders['hit_hard'][0]; g_ref = 10 ** (HEADROOM_DB / 20) / np.abs(ref).max(); L_ref = loud(ref) * g_ref
index = {}
for sid, _, nv, mix in SOUNDS:
    files = []
    for v, y in enumerate(renders[sid], 1):
        y = y * (L_ref * 10 ** (mix / 20) / loud(y))   # exact mix level; ±1.5 dB variance is added at runtime
        if np.abs(y).max() > 10 ** (-1 / 20): y = y / np.abs(y).max() * 10 ** (-1 / 20)
        name = f'{sid}-{v}'
        pcm = (np.clip(y, -1, 1) * 32767).astype(np.int16)
        if args.wav:
            wavfile.write(f'{args.out}/{name}.wav', SR, pcm)
        else:
            with tempfile.NamedTemporaryFile(suffix='.wav') as t:
                wavfile.write(t.name, SR, pcm)
                subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', t.name, '-ac', '1', '-b:a', '96k', f'{args.out}/{name}.mp3'], check=True)
        files.append(name)
    peak_t = float(np.argmax(np.abs(renders[sid][0]))) / SR
    index[sid] = {'variants': nv, 'dur': round(len(renders[sid][0]) / SR, 3), 'peak': round(peak_t, 3), 'mixDb': mix}
json.dump(index, open(f'{args.out}/index.json', 'w'), indent=1)
print(args.out, sum(v['variants'] for v in index.values()), 'files')
