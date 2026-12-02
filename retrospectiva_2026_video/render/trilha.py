"""Trilha instrumental original da Retrospectiva 2026 (gerada por síntese, sem material de terceiros).

Uso: python3 render/trilha.py [duração_em_s] → output/trilha_retrospectiva_2026.wav
Progressão I–V–vi–IV em Dó maior, 96 bpm. Seções acompanham o roteiro do vídeo.
"""
import sys, wave
import numpy as np

SR = 44100
DUR = float(sys.argv[1]) if len(sys.argv) > 1 else 240.0
BPM = 96
BEAT = 60 / BPM
BAR = 4 * BEAT
N = int(SR * DUR)
rng = np.random.default_rng(2026)

# marcos (s) – coincidem com as cenas do vídeo
T_BUILD, T_MAIN, T_PESSOAS, T_DESAFIOS, T_FIM = 12.5, 39.0, 189.0, 219.0, 229.5

def midi(m): return 440.0 * 2 ** ((m - 69) / 12)

CHORDS = [  # (fundamental, notas do acorde em MIDI)
    (48, [60, 64, 67, 72]),   # C
    (43, [59, 62, 67, 71]),   # G
    (45, [57, 60, 64, 69]),   # Am
    (41, [57, 60, 65, 69]),   # F
]
L = np.zeros(N); R = np.zeros(N)

def add(sig, t0, gain=1.0, pan=0.0):
    i = int(t0 * SR)
    if i >= N: return
    sig = sig[: N - i]
    L[i:i + len(sig)] += sig * gain * (1 - pan) ** .5 if pan > 0 else sig * gain
    R[i:i + len(sig)] += sig * gain * (1 + pan) ** .5 if pan < 0 else sig * gain

def env(n, a, r, sustain=True):
    t = np.arange(n) / SR
    e = np.minimum(1, t / max(a, 1e-4))
    if sustain:
        rel = np.clip((n / SR - t) / r, 0, 1)
        return e * rel
    return e * np.exp(-t / r)

def lowpass(x, cutoff):
    # filtro passa-baixa de 1 polo aplicado no domínio da frequência (só numpy)
    a = np.exp(-2 * np.pi * cutoff / SR)
    n = len(x); m = 1 << int(np.ceil(np.log2(n + SR // 4)))
    w = 2 * np.pi * np.fft.rfftfreq(m)
    H = (1 - a) / (1 - a * np.exp(-1j * w))
    return np.fft.irfft(np.fft.rfft(x, m) * H, m)[:n]

def pad(freq, dur):
    n = int(dur * SR); t = np.arange(n) / SR
    s = sum(np.sin(2 * np.pi * freq * d * t + rng.random() * 6) for d in (0.996, 1.0, 1.004))
    s += 0.35 * sum(np.sin(2 * np.pi * 2 * freq * d * t) for d in (0.998, 1.002))
    return lowpass(s, 1800) * env(n, 1.2, 1.4) / 4

def pluck(freq, dur=1.6, bright=1.0):
    n = int(dur * SR); t = np.arange(n) / SR
    s = (np.sin(2 * np.pi * freq * t) + .45 * bright * np.sin(4 * np.pi * freq * t) * np.exp(-t * 3)
         + .2 * bright * np.sin(6 * np.pi * freq * t) * np.exp(-t * 5))
    return s * env(n, .004, .55, sustain=False)

def bass(freq, dur):
    n = int(dur * SR); t = np.arange(n) / SR
    s = np.tanh(1.6 * (np.sin(2 * np.pi * freq * t) + .3 * np.sin(4 * np.pi * freq * t)))
    return lowpass(s, 600) * env(n, .01, .25)

def kick():
    n = int(.45 * SR); t = np.arange(n) / SR
    f = 50 + 90 * np.exp(-t * 28)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9)

def hat():
    n = int(.08 * SR); t = np.arange(n) / SR
    w = rng.standard_normal(n); w = w - lowpass(w, 6000)
    return w * np.exp(-t * 60)

def snap():
    n = int(.25 * SR); t = np.arange(n) / SR
    w = rng.standard_normal(n); w = lowpass(w, 4000) - lowpass(w, 900)
    return w * np.exp(-t * 22)

ARP = [0, 1, 2, 3, 2, 1, 2, 3]   # índice das notas do acorde, em colcheias
MELODY = [  # melodia simples para "Pessoas" (graus por compasso, semínimas)
    [76, 74, 72, 74], [74, 71, 67, 71], [72, 76, 79, 76], [77, 76, 74, 72]]

nbars = int(np.ceil(DUR / BAR))
for b in range(nbars):
    t0 = b * BAR
    root, notes = CHORDS[b % 4]
    pessoas = T_PESSOAS <= t0 < T_DESAFIOS
    fim = t0 >= T_FIM
    # pad
    for m in notes[:3]:
        add(pad(midi(m), BAR + 1.2), t0, .16 if not pessoas else .2)
    # arpejo
    for k, idx in enumerate(ARP):
        g = .07 if t0 < T_BUILD else .085
        if pessoas: g = .06
        add(pluck(midi(notes[idx] + 12), bright=.8), t0 + k * BEAT / 2, g, pan=(-.3 if k % 2 else .3))
    # baixo
    if t0 >= T_BUILD and not fim:
        for k in range(4):
            add(bass(midi(root), BEAT * .95), t0 + k * BEAT, .2 if not pessoas else .14)
    # melodia em Pessoas e no final
    if pessoas or fim:
        for k, m in enumerate(MELODY[b % 4]):
            add(pluck(midi(m), 2.2, bright=.6), t0 + k * BEAT, .11)
    # bateria
    if (T_MAIN <= t0 < T_PESSOAS) or (T_DESAFIOS <= t0 < T_FIM):
        for k in range(4):
            add(kick(), t0 + k * BEAT, .42 if k % 2 == 0 else .3)
            if k % 2 == 1: add(snap(), t0 + k * BEAT, .10)
    if T_BUILD <= t0 < T_PESSOAS or T_DESAFIOS <= t0 < T_FIM:
        for k in range(8):
            add(hat(), t0 + k * BEAT / 2, .032 if k % 2 else .018, pan=.4)

# acorde final de Dó sustentado
for m in (48, 60, 64, 67, 72):
    add(pad(midi(m), 6.0), DUR - 6.0, .16)

# reverberação simples (ecos difusos)
def reverb(x):
    y = x.copy()
    for d, g in ((.031, .35), (.047, .3), (.071, .25), (.113, .2), (.173, .15), (.257, .1)):
        k = int(d * SR); y[k:] += x[:-k] * g
    return lowpass(y, 7000)
L, R = reverb(L), reverb(R)

# fades e normalização
t = np.arange(N) / SR
fade = np.minimum(1, t / 2.5) * np.clip((DUR - t) / 4.5, 0, 1)
L *= fade; R *= fade
peak = max(np.abs(L).max(), np.abs(R).max())
L, R = L / peak * .89, R / peak * .89
out = (np.stack([L, R], 1) * 32767).astype(np.int16)
path = 'output/trilha_retrospectiva_2026.wav'
with wave.open(path, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(out.tobytes())
print(path, DUR, 's')
