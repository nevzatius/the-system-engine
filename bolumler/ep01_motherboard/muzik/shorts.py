"""The System · Shorts döngüsü (9:16, 17,1 sn) — müzik + ortam sesi, dikişsiz döngü.
Görüntü: 0 masa → 2 fan → 3–6 şehir yükselir → 6,5–10 caddeye iniş → 11,9 ev → 15,9 pencereden içeri (oda = başlangıç).
Yöntem: aynı döngü 3 kez yazılır, ortadaki kesilir ve başı sonuna çapraz geçişle bağlanır → son örnek = ilk örnek.
Çıktı: muzik/shorts_dongu.wav   Kullanım: python shorts.py
"""
import sys, pathlib, subprocess, random, wave
import numpy as np
BURA = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(BURA.parents[2] / 'motor'))
from besteci import Beste, GM, DAVUL
import sesfx as fx

T = 17.1; B = T / 32                      # 32 vuruş = bir döngü (≈112 BPM, şehir teması temposu)
rnd = random.Random(5)
b = Beste()
cel = b.parca('celesta', GM['celesta']); arp = b.parca('arp', GM['arp']); yay = b.parca('yaylilar', GM['yaylilar_yavas'])
piz = b.parca('pizzicato', GM['pizzicato']); kl = b.parca('klarnet', GM['klarnet']); kb = b.parca('kontrbas', GM['kontrbas'])
mk = b.parca('muzik_kutusu', GM['muzik_kutusu']); glk = b.parca('glokenspil', GM['glokenspil']); flt = b.parca('flut', GM['flut'])
OLC = ['D', 'E', 'F#', 'A', 'B']

def dongu(o):
    t_ = lambda t: o + t
    # masa: yumuşak yaylı zemin + arp (oda = döngünün başı ve sonu aynı akor)
    yay.akor(t_(0), ['D3', 'A3', 'F#4'], 6.2, 52); yay.kabar(t_(0), t_(6), 50, 70)
    for i, n in enumerate(['D4', 'F#4', 'A4', 'D5']): arp.nota(t_(.1 + i * B / 2), n, 1.5, 50)
    # 3–6,5: şehir yükselir — çelesta pırıltısı, gittikçe tizleşir
    t = 2.9
    while t < 6.6:
        oktav = 5 + int((t - 2.9) / 1.4); cel.nota(t_(t), f"{rnd.choice(OLC)}{min(7, oktav)}", .5, 50 + 8 * (t - 2.9)); t += .13
    # 6,5–12,8: caddeye iniş, şehir teması (özgün; Sahne 1'deki temanın ilk yarısı)
    yay.akor(t_(6.2), ['G3', 'D4', 'B4'], 2.2, 60); yay.akor(t_(8.4), ['D3', 'A3', 'F#4'], 4.4, 62); yay.kabar(t_(6.2), t_(12.8), 62, 74)
    T0 = 8.55
    tema = [(0, 'A4', .5), (.5, 'D5', .5), (1, 'F#5', 1), (2, 'E5', .5), (2.5, 'D5', .5), (3, 'B4', .5), (3.5, 'A4', .5),
            (4, 'G4', .5), (4.5, 'B4', .5), (5, 'D5', 1), (6, 'C#5', .5), (6.5, 'E5', .5), (7, 'A4', 1)]
    for (v, n, s) in tema: kl.nota(t_(T0 + v * B), n, s * B * .85, 84)
    akorlar = [['D4', 'F#4', 'A4'], ['G3', 'B3', 'D4'], ['D4', 'F#4', 'A4'], ['A3', 'C#4', 'E4']]; basN = ['D2', 'G2', 'D2', 'A2']
    for olcu in range(4):
        t0 = T0 - 2 * B + olcu * 2 * B
        piz.nota(t_(t0), basN[olcu], B * .4, 88); piz.nota(t_(t0 + B), basN[olcu].replace('2', '3'), B * .4, 80)
        for k in (.5, 1.5): piz.akor(t_(t0 + k * B), akorlar[olcu], B * .3, 66)
    kb.nota(t_(T0 + 6 * B), 'A2', 2 * B, 70)
    # 11,9–15,9: ev, ışığı yanan pencere — müzik kutusu, yavaşlayan arpej (sıcak, sakin)
    yay.akor(t_(12.0), ['B2', 'F#3', 'D4'], 2.3, 58); yay.akor(t_(14.3), ['G2', 'D3', 'B3'], 1.8, 56); yay.kabar(t_(12), t_(15.8), 72, 50)
    for i, n in enumerate(['B4', 'D5', 'F#5', 'D5', 'B4', 'D5', 'G5', 'D5', 'B4', 'G4']):
        mk.nota(t_(12.2 + i * B * (1 + i * .04)), n, .9, 72 - i * 2)
    flt.nota(t_(14.4), 'F#5', 1.2, 55); flt.nota(t_(15.2), 'E5', .6, 50)
    # 15,9: camdan geçiş — arp glissandosu + çan (A5) ve oda akoru (döngü başı)
    for i, n in enumerate(['A4', 'B4', 'D5', 'E5', 'F#5', 'A5', 'B5', 'D6']): arp.nota(t_(15.55 + i * .045), n, .9, 58 + i * 3)
    glk.nota(t_(15.95), 'A5', 2.0, 80); glk.nota(t_(15.95), 'A6', 1.5, 45)
    yay.akor(t_(15.9), ['D3', 'A3', 'F#4'], 1.4, 48)

for k in range(3): dongu(k * T)
mid, wm = BURA / 'shorts_dongu.mid', BURA / 'shorts_muzik.wav'
b.yaz(mid); b.seslendir(mid, wm)

# --- ortam ve efekt (3 döngü) ---
S = fx.Kanal(3 * T + 2)
oda = fx.oda(3 * T + 1); S.ekle(0, oda, .08)                                   # oda uğultusu (her yerde, alçak)
for k in range(3):
    o = k * T
    S.ekle(o + 1.5, fx.fan_donusu(1.8, 90, 200), .10, -.3)                      # soğutucu fanın yanından geçiş
    S.ekle(o + 3.0, fx.elektrik_vizilti(12.9) * fx.zarf(int(12.9 * fx.SR), 2.5, 1.2), .035)   # şehir elektriği
    S.ekle(o + 6.6, fx.vuus(1.9, 300, 3500), .30)                               # caddeye dalış
    sokak = fx.bant(fx.gurultu(7.0), 150, 900) * fx.zarf(int(7.0 * fx.SR), 1.5, 1.5)
    S.ekle(o + 8.6, fx.normal(sokak, .5), .07)                                  # uzak sokak uğultusu
    S.ekle(o + 15.5, fx.gecis(.8), .22)                                         # camdan geçiş
wf = BURA / 'shorts_efekt.wav'; S.yaz(wf)

ham = BURA / 'shorts_ham.wav'
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(wm), '-i', str(wf), '-filter_complex',
  '[0:a]aecho=0.8:0.6:60|110:0.18|0.12[m];[1:a]volume=0.9[s];[m][s]amix=inputs=2:normalize=0,atrim=0:' + f'{3 * T:.3f}' + ',loudnorm=I=-14:TP=-1.5:LRA=11[o]',
  '-map', '[o]', '-ar', '48000', '-ac', '2', str(ham)], check=True)

# --- ortadaki döngüyü kes, başını bir önceki döngünün sonuyla çapraz bağla ---
with wave.open(str(ham)) as w: sr = w.getframerate(); x = np.frombuffer(w.readframes(w.getnframes()), '<i2').reshape(-1, 2).astype(np.float32)
n, f = int(round(T * sr)), int(.4 * sr)
y = x[n:2 * n].copy(); kuyruk = x[2 * n:2 * n + f]
a = np.linspace(0, 1, f)[:, None]; y[:f] = y[:f] * a + kuyruk * (1 - a)
cikti = BURA / 'shorts_dongu.wav'
with wave.open(str(cikti), 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes(np.clip(y, -32768, 32767).astype('<i2').tobytes())
print('tamam:', cikti, f'{len(y) / sr:.3f} sn')
