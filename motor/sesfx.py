"""The System — ortam sesi ve karikatür efektleri (numpy ile sentez, harici örnek yok).
Ses, stereo float32 dizisi üzerinde zamanla yerleştirilir: s = Kanal(sure); s.ekle(t, sinyal, kazanc, pan); s.yaz('x.wav')
"""
import numpy as np, wave

SR = 48000
_rng = np.random.default_rng(7)

def gurultu(sure, renk='beyaz'):
    n = int(sure * SR); x = _rng.standard_normal(n).astype(np.float32)
    if renk == 'kahve': x = np.cumsum(x); x -= np.convolve(x, np.ones(4801) / 4801, 'same'); x /= (np.abs(x).max() + 1e-9)
    return x

def bant(x, f_alt, f_ust):
    """FFT ile bant geçiren süzgeç (f_alt/f_ust sabit)."""
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X[(f < f_alt) | (f > f_ust)] = 0
    return np.fft.irfft(X, len(x)).astype(np.float32)

def kayan_bant(x, f0, f1, genislik=.35, parca=2048):
    """Merkezi zamanla f0 → f1 kayan bant süzgeç (vuuş, dönen fan)."""
    y = np.zeros_like(x); pen = np.hanning(parca).astype(np.float32); adim = parca // 2
    for i in range(0, len(x) - parca, adim):
        u = i / max(1, len(x) - parca); fc = f0 * (f1 / f0) ** u
        seg = bant(x[i:i + parca] * pen, fc * (1 - genislik), fc * (1 + genislik)); y[i:i + parca] += seg
    return y

def zarf(n, atak=.01, birak=.2, egri=None):
    t = np.arange(n) / SR; T = n / SR
    e = np.minimum(1, t / max(atak, 1e-4)) * np.minimum(1, (T - t) / max(birak, 1e-4))
    return np.clip(e, 0, 1).astype(np.float32) if egri is None else egri(t).astype(np.float32)

def normal(x, tepe=1.0): return (x / (np.abs(x).max() + 1e-9) * tepe).astype(np.float32)

# --- efektler ---
def role_tik():
    n = int(.06 * SR); x = gurultu(.06) * np.exp(-np.arange(n) / SR / .004)
    return normal(bant(x, 1500, 9000) + .5 * bant(x, 200, 800), .9)
def elektrik_vizilti(sure, temel=60):
    t = np.arange(int(sure * SR)) / SR
    x = sum(np.sin(2 * np.pi * temel * k * t) / k ** 1.3 for k in range(1, 9)) + .15 * bant(gurultu(sure), 80, 2000)
    return normal(x.astype(np.float32), .8)
def vuus(sure=1.2, f0=250, f1=3500):
    x = kayan_bant(gurultu(sure), f0, f1, .5); return normal(x * zarf(len(x), sure * .45, sure * .5), .9)
def fan_donusu(sure, f0=60, f1=260):
    x = kayan_bant(gurultu(sure), f0, f1, .25) + .4 * kayan_bant(gurultu(sure), f0 * 7, f1 * 7, .1)
    return normal(x * zarf(len(x), sure * .6, .3), .8)
def minik_adim():
    n = int(.03 * SR); x = gurultu(.03) * np.exp(-np.arange(n) / SR / .005); return normal(bant(x, 900, 6000), .6)
def gecis(sure=.9):                                               # yanından hızla geçme (vuuş + yükselip alçalan perde)
    x = kayan_bant(gurultu(sure), 1800, 500, .4); return normal(x * zarf(len(x), sure * .5, sure * .5), .9)
def oda(sure): return normal(bant(gurultu(sure, 'kahve'), 30, 400), .5)       # uyuyan şehir / oda uğultusu

class Kanal:
    def __init__(self, sure): self.x = np.zeros((int(sure * SR) + SR, 2), np.float32)
    def ekle(self, t, sinyal, kazanc=1.0, pan=0.0):
        i = int(t * SR); n = min(len(sinyal), len(self.x) - i)
        if n <= 0 or i < 0: return
        sol, sag = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
        self.x[i:i + n, 0] += sinyal[:n] * kazanc * sol; self.x[i:i + n, 1] += sinyal[:n] * kazanc * sag
    def yaz(self, yol):
        y = np.clip(self.x, -1, 1); d = (y * 32767).astype('<i2')
        with wave.open(str(yol), 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(d.tobytes())
