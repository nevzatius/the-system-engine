"""Ep.1 Motherboard — bölüm müziği + ortam sesleri (346,5 sn). Görüntüye göre bestelenmiştir; bütün melodiler özgündür.
Kullanım: python bolum.py V1|V2|V3   →  muzik/ep01_<V>.wav
  V1 klasik karikatür · V2 sıcak/duygusal · V3 sade (müzik kutusu, oyuncak)
Zamanlar bölümün genel saniyeleridir (mod=bolum). Ayrıntı: hikaye/muzik_plani.md
"""
import sys, pathlib, subprocess, random
BURA = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(BURA.parents[2] / 'motor'))
from besteci import Beste, GM, DAVUL
import sesfx as fx

VER = (sys.argv[1] if len(sys.argv) > 1 else 'V1').upper()
SURE = 346.5
rnd = random.Random(23)
# ---------- versiyon ayarları: rol → çalgı, komik vurgu dozu, ortam sesi seviyesi ----------
CALGI = {
  'V1': dict(mel='klarnet', akor='pizzicato', bas='pizzicato', ped='yaylilar', sp1='ksilofon', sp2='flut', bk1='cello', bk2='fagot',
             vur='sordinli_trompet', alc='trombon', arp='arp', par='glokenspil', tim='timpani', kut='celesta'),
  'V2': dict(mel='keman', akor='yaylilar_yavas', bas='kontrbas', ped='yaylilar', sp1='flut', sp2='celesta', bk1='cello', bk2='korno',
             vur='korno', alc='trombon', arp='arp', par='glokenspil', tim='timpani', kut='piyano'),
  'V3': dict(mel='muzik_kutusu', akor='arp', bas='piyano', ped='yaylilar_yavas', sp1='glokenspil', sp2='celesta', bk1='piyano', bk2='muzik_kutusu',
             vur='ksilofon', alc='piyano', arp='arp', par='glokenspil', tim='timpani', kut='muzik_kutusu')}[VER]
KOMIK = {'V1': 1.0, 'V2': .45, 'V3': .3}[VER]          # komik vurguların şiddeti
ORTAM = {'V1': 1.0, 'V2': .85, 'V3': 1.35}[VER]        # ortam sesi seviyesi
b = Beste()
P = {rol: b.parca(rol, GM[ad], buk_araligi=12 if rol == 'alc' else 2) for rol, ad in CALGI.items()}
isl = b.parca('islik', GM['islik'], buk_araligi=12)          # kayan düdük
trb = P['alc']                                                # trombon kayışları alçak pirinç kanalında
dav = b.parca('davul', 0, davul=True)
def n(rol, t, nota, sure, v=90): P[rol].nota(t, nota, sure, v)
def akor(rol, t, notalar, sure, v=80, arpej=0): P[rol].akor(t, notalar, sure, v, arpej)
def vurgu(v): return max(1, int(v * (.55 + .45 * KOMIK)))

# ---------- motifler ----------
def sehir_temasi(t0, olcu=8, bpm=112, v=90, minorlu=False):
    B = 60 / bpm
    tema = [(0, 'A4', .5), (.5, 'D5', .5), (1, 'F#5', 1), (2, 'E5', .5), (2.5, 'D5', .5), (3, 'B4', .5), (3.5, 'A4', .5),
            (4, 'G4', .5), (4.5, 'B4', .5), (5, 'D5', 1), (6, 'C#5', .5), (6.5, 'E5', .5), (7, 'A4', 1),
            (8, 'A4', .5), (8.5, 'D5', .5), (9, 'F#5', 1), (10, 'G5', .5), (10.5, 'F#5', .5), (11, 'E5', .5), (11.5, 'D5', .5),
            (12, 'E5', .5), (12.5, 'C#5', .5), (13, 'A4', .5), (13.5, 'B4', .5), (14, 'D5', 1.5)]
    akorlar = [['D4', 'F#4', 'A4'], ['G3', 'B3', 'D4'], ['D4', 'F#4', 'A4'], ['A3', 'C#4', 'E4']]; basN = ['D2', 'G2', 'D2', 'A2']
    tekrar = olcu // 8
    for r in range(max(1, tekrar)):
        for (vv, nn, s) in tema:
            nn2 = nn.replace('F#', 'F') if minorlu else nn
            n('mel', t0 + (r * 16 + vv) * B, nn2, s * B * .8, v)
    for o in range(olcu):
        tt = t0 + o * 2 * B; i = o % 4
        n('bas', tt, basN[i], B * .5, v + 8); n('bas', tt + B, basN[i].replace('2', '3'), B * .5, v)
        for k in (.5, 1.5): akor('akor', tt + k * B, akorlar[i], B * .35, v - 12)
    return t0 + olcu * 2 * B
def spark_kosu(t, yukari=True, uzun=5, hiz=1.0, v=106):
    sira = ['D5', 'E5', 'F#5', 'A5', 'B5', 'D6'][:uzun]
    if not yukari: sira = sira[::-1]
    for i, nn in enumerate(sira):
        n('sp1', t + i * .13 / hiz, nn, .12, v); n('sp2', t + i * .13 / hiz, nn.replace('6', '5').replace('5', '4', 1) if '6' not in nn else 'D5', .12, v * .7)
BEKCI_MAJ = [(0, 'D4', 1.5), (1.5, 'C#4', .5), (2, 'A3', 1), (3, 'B3', 1), (4, 'D4', 1), (5, 'E4', 1), (6, 'F#4', 2)]
BEKCI_MIN = [(0, 'D4', 1.5), (1.5, 'C#4', .5), (2, 'A3', 1), (3, 'Bb3', 1), (4, 'D4', 1), (5, 'E4', 1), (6, 'F4', 2)]
def bekci_motifi(t0, bpm=70, minor=False, rol='bk1', oktav=0, v=88, eslik=True):
    B = 60 / bpm
    for (vv, nn, s) in (BEKCI_MIN if minor else BEKCI_MAJ):
        if oktav: nn = nn[:-1] + str(int(nn[-1]) + oktav)
        n(rol, t0 + vv * B, nn, s * B * .95, v)
    if eslik: akor('ped', t0, ['D3', 'F3' if minor else 'F#3', 'A3'], 4 * B, v - 30); akor('ped', t0 + 4 * B, ['G2', 'D3', 'Bb3' if minor else 'B3'], 4 * B, v - 30)
    return t0 + 8 * B
def nabiz(t0, t1, aralik, v=55):
    t = t0
    while t < t1: n('tim', t, 'D2', .5, v); n('tim', t + .22, 'D2', .4, v * .6); t += aralik
def kayan_dudük(t, yukari=True, sure=.5):
    if KOMIK < .5: return
    isl.nota(t, 'D5', sure, 85); isl.kay(t, t + sure, -1 if yukari else 1, 1 if yukari else -1)
def trombon_kayisi(t, sure=.8):
    if KOMIK < .4: n('bk1', t, 'A2', sure, 60); return
    trb.nota(t, 'A3', sure, vurgu(100)); trb.kay(t, t + sure, 0, -1); trb.buk(t + sure + .05, 0)
def ta_da(t):
    akor('vur', t, ['D5', 'F#5'], .16, vurgu(105)); akor('vur', t + .2, ['D5', 'F#5', 'A5', 'D6'], .9, vurgu(110))
def zil(t, v=90): dav.nota(t, DAVUL['ziller'], 1.5, vurgu(v))

# ==================== M1 · MASA (0–25) ====================
P['ped'].kabar(0, 4, 20, 55); akor('ped', 0, ['D3', 'A3', 'E4'], 12, 50)
for i, (t, nn) in enumerate([(1.0, 'D5'), (2.4, 'C#5'), (4.2, 'A4'), (6.0, 'B4')]): n('kut', t, nn, 2, 55)   # Bekçi motifinin ilk ipucu
akor('ped', 12, ['G2', 'D3', 'B3'], 8, 48); P['ped'].kabar(15.5, 22.5, 40, 75)
for i, nn in enumerate(['D3', 'A3', 'D4', 'F#4', 'A4', 'D5', 'F#5', 'A5']): n('arp', 22.5 + i * .3, nn, 2, 60 + i * 3)
# ==================== M2 · UYANIŞ (25–75) ====================
OLC = ['D', 'E', 'F#', 'A', 'B']
for i, nn in enumerate(['D3', 'A3', 'D4', 'F#4', 'A4', 'D5']): n('arp', 25.2 + i * .35, nn, 2.5, 50)
t = 25.6
while t < 31:
    yog = 1.0 if 26.4 <= t <= 29 else .35
    if rnd.random() < yog: n('kut', t, f"{rnd.choice(OLC)}{min(7, 5 + int((t - 25.6) / 2.2))}", .6, 45 + 30 * yog)
    t += .11 if yog == 1.0 else .28
akor('ped', 25, ['D3', 'A3', 'F#4'], 8, 55)
n('bas', 31, 'D2', 2.6, 70)
n('akor', 33.5, 'D3', .3, 118); n('tim', 33.5, 'D2', 1.2, 112); dav.nota(33.5, DAVUL['yan_cubuk'], .1, 105)
gl = [f"{x}{o}" for o in (4, 5, 6) for x in ['D', 'E', 'F#', 'G', 'A', 'B', 'C#']] + ['D7']
for i, nn in enumerate(gl): n('arp', 33.55 + i * .065, nn, .9, 66 + i)
B112 = 60 / 112; t = 35.3
while t < 37.5: n('bas', t, 'D2' if int((t - 35.3) / (B112 / 2)) % 2 == 0 else 'A2', .2, 78); t += B112 / 2
n('par', 36.0, 'A5', 2.5, 118); n('par', 36.0, 'A6', 2.5, 70)
son = sehir_temasi(37.5, olcu=8)
for c in [37.8, 38.5, 39.1, 39.7, 40.3, 40.8, 41.5, 42.2]: n('akor', c, rnd.choice(['A5', 'D6', 'F#5']), .15, 70)
akor('ped', 45, ['D3', 'A3', 'D4', 'F#4'], 14, 66); P['ped'].kabar(45, 59, 55, 85)
spark_kosu(45.0, True, 6)
for j, tt in enumerate([46.9, 48.75, 50.6, 52.45, 54.3, 56.15, 58.0]):
    spark_kosu(tt, j % 2 == 1); akor('vur', tt + .05, ['D5', 'F#5', 'A5'], .14, vurgu(98))
t = 45.0
while t < 59: n('bas', t, 'D2' if int((t - 45) / (B112 / 2)) % 4 < 2 else 'A2', .15, 86); t += B112 / 2
zil(59.0, 70); kayan_dudük(59.0, False, .6)
sehir_temasi(59.6, olcu=8, v=84)                                    # vinç: şehir teması tam, sıcak
P['ped'].kabar(64, 75, 60, 95); akor('ped', 64, ['D3', 'A3', 'D4', 'F#4', 'A4'], 11, 72)
akor('ped', 75, ['G2', 'D3', 'B3'], 4, 50)                          # geçiş: tema incelir
# ==================== M3 · BEKÇİ (79–115) ====================
bekci_motifi(79.0, 70, rol='bk1'); n('bk2', 79.0 + 8 * 60 / 70 * .5, 'D3', 1.5, 60)
n('bk1', 83.0, 'A3', 2.8, 70); nabiz(83.2, 85.8, .9, 40)                   # kulak kulede
n('akor', 86.4, 'A4', .2, 92); n('akor', 87.3, 'D5', .2, 92)               # iki okşama
for i, tt in enumerate([91, 92.2, 93.2, 94.0, 94.6]): spark_kosu(tt, True, 3 + (i % 3), 1 + i * .25, 80 + i * 6)   # Spark yaklaşır
zil(95.0, 85); P['ped'].kabar(94.4, 95.2, 60, 110); akor('ped', 94.4, ['D4', 'G#4', 'C5'], .8, 95)        # kıl payı
kayan_dudük(95.2, True, .35)
if KOMIK >= .4: P['bk2'].nota(97.4, 'A3', .45, vurgu(95)); P['bk2'].nota(97.9, 'F3', .7, vurgu(90))        # göz devirme "va-vaaa"
else: n('bk2', 97.4, 'A3', 1.0, 65)
n('vur', 99.0, 'A5', .14, vurgu(95))                                        # sırıtma
spark_kosu(100.0, True, 6, 1.4); kayan_dudük(100.2, True, .6)
for i in range(3): n('bk2', 100.6 + i * .28, 'D3', .14, vurgu(80))           # kıkırdama
akor('ped', 102.4, ['D3', 'F3', 'A3', 'C4'], 3.8, 62); P['ped'].kabar(102.4, 106, 50, 80)                   # ilk minör gölge
P['ped'].cc(104.2, 11, 70)
t = 106.6
while t < 113: n('bas', t, 'D2', .3, 88); n('alc', t, 'D2', .5, vurgu(60)); t += 1.257               # ip çekişleri
P['ped'].kabar(107, 112.6, 45, 92); akor('ped', 107, ['D3', 'A3', 'D4'], 5.6, 70)
for i, nn in enumerate(['D4', 'E4', 'F#4', 'A4', 'B4', 'D5']): n('sp2', 107.4 + i * .9, nn, .8, 70)
akor('arp', 112.6, ['D3', 'A3', 'D4', 'F#4'], 2.5, 70, .08)
akor('ped', 115, ['A2', 'E3', 'C#4'], 3, 50)                          # geçiş
# ==================== M4 · MONTAJ (118–168) ====================
Q = .42
t = 118.0
while t < 127: n('bas', t, 'D2', .2, 80); n('bas', t + Q, 'A2', .2, 70); t += 2 * Q
pk = []; tt = 118.6
for i in range(40): pk.append(tt); tt += [.42, .21, .21, .42, .63][i % 5]
for i, x in enumerate(pk):
    if x + .78 < 127: n('sp1', x + .78, ['D5', 'F#5', 'A5', 'B5', 'D6'][i % 5], .14, 96)      # her yakalama bir nota
for i in range(8): dav.nota(127 + i * (3.6 / 8) * (1 - i * .06), DAVUL['trampet'], .1, 60 + i * 6)   # rekor: hızlanan trampet
sehir_temasi(127.0, olcu=4, bpm=143, v=88)
ta_da(130.6)
for i, nn in enumerate(['D4', 'F#4', 'A4', 'D5', 'F#5', 'A5', 'D6']): n('arp', 133.2 + i * .12, nn, 1, 80)   # reverans
t = 140.0
while t < 142.4: dav.nota(t, DAVUL['tahta_blok_ince'], .1, vurgu(90)); t += .448                  # ayak vuruşu
for i, nn in enumerate(['A4', 'B4', 'C#5', 'D5']): n('akor', 142.5 + i * .27, nn, .12, 70)         # sinsi kaynama
trombon_kayisi(143.6, .9); n('alc', 144.0, 'D2', .4, vurgu(95))                                     # itilme, somurtma
sehir_temasi(145.0, olcu=2, bpm=112, v=72)
bekci_motifi(148.0, 60, rol='bk1', v=80); nabiz(148.4, 158, 2.62, 45)                               # gece nöbeti
P['ped'].kabar(158, 168, 45, 85); akor('ped', 158, ['D3', 'F3', 'Bb3'], 10, 66)                    # örtü: gerilim
spark_kosu(161.5, True, 6, 1.3, 90); n('tim', 164.5, 'D2', 1.0, 95)
P['ped'].kabar(168, 172.5, 60, 100); akor('ped', 168, ['D3', 'A3', 'D4', 'F4'], 4.5, 75)            # masaya çıkış
# ==================== M5 · YÜK (172,5–226,9) ====================
t = 172.5
while t < 176.1: n('kut', t, 'A6', .05, 50 + (t - 172.5) * 12); t += max(.08, .4 - (t - 172.5) * .09)   # yükleme tıkırtısı
P['ped'].kabar(176.5, 181, 50, 100); akor('ped', 176.5, ['D3', 'A3', 'D4'], 4.5, 80)
B138 = 60 / 138; t = 181.0; i = 0
while t < 226.5:                                                                                   # pirinç ostinatosu
    nt = ['D3', 'D3', 'F3', 'D3', 'G3', 'D3', 'F3', 'E3'][i % 8]
    n('alc', t, nt, B138 * .7, 75 + (16 if (i % 3 == 0 and 185 <= t <= 206.5) else 0)); n('bas', t, 'D2', B138 * .5, 70)
    t += B138; i += 1
for x in [190.5]:
    for k, nn in enumerate(['A5', 'G5', 'F5', 'E5', 'D5', 'C5', 'Bb4', 'A4']): n('sp2', x + k * .1, nn, .2, 80)   # örtü kayar
akor('vur', 194.1, ['D3', 'A3', 'D4'], 3, 90); nabiz(197, 201, .55, 70)                            # Bekçi dayanır, zorlanma
zil(203.3, 115); akor('vur', 203.3, ['D3', 'F3', 'Ab3', 'D4'], .6, 118); n('tim', 203.3, 'D2', 1.5, 120)   # düşüş
n('mel', 204.0, 'A5', 6.5, 55); P['mel'].kabar(204, 210.5, 70, 30)                                  # tek yüksek keman/melodi
bekci_motifi(211.7, 60, minor=True, rol='bk1', v=86)                                               # karar
akor('ped', 216.5, ['D3', 'F3', 'A3'], 3.4, 70); P['ped'].kabar(215.6, 219.9, 30, 95)
for i, nn in enumerate(['D4', 'F4', 'A4', 'D5']): n('kut', 216.5 + i * .85, nn, .8, 72)
akor('vur', 219.0, ['D3', 'Eb3', 'A3', 'Bb3'], 7.4, 92); P['vur'].kabar(219, 226.4, 60, 120)         # kule akar
for k in range(10): n('alc', 226.5 + k * .04, 'D2', .05, 60 - k * 5)                                # bant durur gibi
# ==================== M6 · MAVİ (226,9–251,5) — sessizlik ====================
n('mel', 229.1, 'A6', 6, 40); P['mel'].kabar(229.1, 235, 20, 60)
akor('ped', 235.5, ['D4', 'A4'], 8, 38)
for tt, nn in [(244.7, 'D6'), (246.2, 'E6'), (247.6, 'F#6')]: n('kut', tt, nn, 1.4, 62)
# ==================== M7 · ZİNCİR (251,5–296,5) — doruk ====================
bekci_motifi(251.5, 66, rol='kut' if VER != 'V3' else 'bk1', v=78, eslik=False)
akor('kut', 254.7, ['D4', 'F#4', 'A4'], 2.2, 60)
n('par', 260.7, 'D6', 2, 90); P['ped'].kabar(260.7, 264, 30, 70); akor('ped', 260.7, ['D3', 'A3', 'F#4'], 4, 60)
n('kut', 263.6, 'A4', .5, 60); n('kut', 264.5, 'G4', .5, 55); n('kut', 265.6, 'A4', .5, 60)        # tereddüt
n('sp2', 267.7, 'D5', 1.5, 70)
gelis = [269.5 + (281.5 - 269.5) * ((i / 38) ** 1.25) for i in range(39)]                          # halkaya katılanlar
DIZI = ['D4', 'F#4', 'A4', 'D5', 'E5', 'F#5', 'A5', 'B5']
for i, x in enumerate(gelis): n('arp' if i % 2 else 'kut', x, DIZI[i % len(DIZI)], .9, 60 + i)
P['ped'].kabar(269.5, 283.5, 40, 110); akor('ped', 269.5, ['D3', 'A3', 'D4', 'F#4'], 14, 75)
bekci_motifi(275.5, 76, rol='bk1', v=90)
n('par', 283.7, 'A5', 3, 120); n('kut', 283.7, 'D6', 3, 100); zil(283.7, 80)                    # ÇAN
sehir_temasi(283.7, olcu=4, bpm=96, v=96); bekci_motifi(283.7, 72, rol='bk2', v=92, oktav=0)     # tutti, Bekçi motifi majörde
akor('ped', 288, ['D3', 'A3', 'D4', 'F#4', 'A4'], 8.5, 85); P['ped'].kabar(288, 296.5, 95, 60)
# ==================== M8 · AYIN ALTINDA (296,5–316,5) ====================
bekci_motifi(296.6, 72, rol='kut' if VER != 'V2' else 'bk1', v=74, eslik=True)
for i, nn in enumerate(['D4', 'F#4', 'A4', 'D5', 'F#5']): n('arp', 305.1 + i * .14, nn, 1.2, 76)   # fener devri
for k in range(8): n('akor', 306.1 + k * .37, rnd.choice(['A4', 'B4', 'D5']), .12, 62)             # kıpır kıpır
akor('ped', 309, ['D3', 'A3', 'D4', 'F#4'], 7.5, 64); bekci_motifi(309.6, 72, rol='kut', v=70, eslik=False)
# ==================== M9 · DIŞARISI (316,5–346,5) — döngü ====================
for k, nn in enumerate(['A4', 'F#4', 'D4', 'E4', 'F#4', 'A4', 'B4', 'A4']): n('kut', 316.8 + k * .9 * (1 + max(0, k - 5) * .25), nn, .8, 64 - k * 2)
n('kut', 325.3, 'A3', 2.5, 50); P['ped'].kabar(325, 331.5, 50, 0); akor('ped', 325, ['D3', 'A3'], 6.5, 45)
n('bk1', 343.8, 'D4', 2.5, 52)
akor('ped', 344.5, ['D3', 'A3', 'E4'], 2, 25)                                                      # M1'in ilk akoruna bağlanır (döngü)

mid, wav_m = BURA / f'ep01_{VER}.mid', BURA / f'ep01_{VER}_muzik.wav'
b.yaz(mid); b.seslendir(mid, wav_m)

# ==================== ORTAM SESLERİ VE EFEKTLER ====================
S = fx.Kanal(SURE)
def ek(t, sinyal, g, pan=0): S.ekle(t, sinyal, g * ORTAM, pan)
oda_ = fx.oda(25); ek(0, oda_, .08); ek(316.5, fx.oda(30), .08)                                # masa: oda uğultusu (döngüde eşleşir)
ek(.6, fx.vuus(1.8, 400, 1200), .08, -.3)                                                       # elin kalkışı
ek(22.5, fx.vuus(2.6, 150, 2500), .2)                                                           # dalış
ek(25, fx.oda(8.6), .1)
ek(33.5, fx.role_tik(), .7); ek(33.5, fx.vuus(1.6, 200, 4000), .35)
sehir = fx.elektrik_vizilti(226.5 - 33.6); ek(33.6, sehir * fx.zarf(len(sehir), 1.5, .3), .045)
ek(35.3, fx.fan_donusu(226.5 - 35.3, 60, 220), .1)
for _ in range(110): t = rnd.uniform(37.6, 59); ek(t, fx.minik_adim(), rnd.uniform(.05, .14), rnd.uniform(-.8, .8))
ek(44.9, fx.gecis(.9), .45, .6); t = 45.0
while t < 59: ek(t, fx.minik_adim(), .18); t += .085
ek(75, fx.vuus(4, 300, 1500), .12)                                                              # uçuş
t = 79.0
while t < 83: ek(t, fx.vuus(.5, 1500, 3000), .05, .4); t += 1.14                                 # cila
ek(83, fx.elektrik_vizilti(2.8, 48), .06)                                                       # kulenin uğultusu
for x in (86.4, 87.3): ek(x, fx.minik_adim(), .3)
t = 91.0
while t < 94.5: ek(t, fx.vuus(.25, 600, 1800), .07, .3); t += .45                                # bez silkeleme
t = 91.0
while t < 95.2: ek(t, fx.minik_adim(), .08 + (t - 91) * .04); t += .085
ek(95.0, fx.gecis(.7), .55, -.4)
ek(100.0, fx.gecis(.9), .4, .5)
t = 106.6
while t < 113: ek(t, fx.fan_donusu(.6, 40, 70), .25); t += 1.257                                # ip gıcırtısı
ek(107, fx.vuus(5.6, 200, 900), .1)                                                             # örtü yükselir
ek(115, fx.vuus(3, 300, 1500), .1)
for x in pk:
    if x + .78 < 127: ek(x + .78, fx.minik_adim(), .25, rnd.uniform(-.5, .5))                   # paket yakalama
for _ in range(60): ek(rnd.uniform(130.6, 132.4), fx.minik_adim(), .12, rnd.uniform(-1, 1))      # alkış
ek(143.6, fx.role_tik(), .25)                                                                   # itilme
ek(168, fx.vuus(4.5, 200, 2500), .18)
ek(172.5, fx.oda(4), .15)
ek(176.5, fx.vuus(4.5, 150, 3000), .22)
ek(181, fx.fan_donusu(45.5, 120, 520), .18)                                                     # saray kükrer
t = 185.0
while t < 226.5:
    if t < 206.5 or t > 218.5: ek(t, fx.vuus(.9, 80, 900), .16)                                 # voltaj halkaları
    t += 1.304
ek(190.5, fx.vuus(1.2, 1500, 300), .22)                                                         # örtü kayar
t = 193.1
while t < 194.4: ek(t, fx.minik_adim(), .25); t += .14
ek(202.3, fx.gecis(1.0), .5); ek(203.3, fx.role_tik(), .5)                                      # fırlatılma, düşüş
for _ in range(30): ek(rnd.uniform(203.4, 210.5), fx.minik_adim(), .06, rnd.uniform(-.2, .2))    # damlayan ışık
t = 216.5
while t < 219.9: ek(t, fx.minik_adim(), .2); t += .22
ek(219, fx.oda(7.4), .35)                                                                       # akış + sarsıntı gürlemesi
ek(226.5, fx.kayan_bant(fx.gurultu(.5), 900, 60, .3) * .8, .3)                                  # güç düşer
# 226,9–283,7: sessizlik (yalnız çok hafif yüksek bir uğultu)
ek(229.1, fx.normal(fx.bant(fx.gurultu(6), 3800, 4400), .2) * fx.zarf(int(6 * fx.SR), 2, 2), .05)
ek(260.7, fx.vuus(2, 2000, 6000), .08)
for x in gelis: ek(x - .4, fx.minik_adim(), .12, rnd.uniform(-.6, .6))
ek(283.7, fx.role_tik(), .35); ek(283.7, fx.vuus(2, 150, 3500), .3)
sehir2 = fx.elektrik_vizilti(325.2 - 283.8); ek(283.8, sehir2 * fx.zarf(len(sehir2), 2, .3), .04)
ek(284.5, fx.fan_donusu(40.7, 40, 150), .08)
ek(296.5, fx.vuus(5, 200, 1200), .1)
ek(301, fx.normal(fx.bant(fx.gurultu(15.5), 800, 5000), .3) * fx.zarf(int(15.5 * fx.SR), 3, 3), .05)   # tepe rüzgârı
ek(305.1, fx.minik_adim(), .3)
ek(316.5, fx.vuus(6, 200, 1800), .14)
ek(325.1, fx.role_tik(), .8); ek(325.2, fx.kayan_bant(fx.gurultu(1.5), 1200, 80, .3) * .7, .25)        # düğme, güç iner
ek(325.2, fx.fan_donusu(5, 220, 40), .12)                                                       # fan durur
ek(327.0, fx.normal(fx.bant(fx.gurultu(16.8), 300, 3000), .3) * fx.zarf(int(16.8 * fx.SR), 1, 1), .06)  # el masada kayar
ek(343.8, fx.minik_adim(), .25)
wav_s = BURA / f'ep01_{VER}_efekt.wav'; S.yaz(wav_s)

cikti = BURA / f'ep01_{VER}.wav'
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(wav_m), '-i', str(wav_s), '-filter_complex',
  f'[0:a]aecho=0.8:0.6:60|110:0.18|0.12[m];[1:a]volume=0.9[s];[m][s]amix=inputs=2:normalize=0,atrim=0:{SURE},loudnorm=I=-16:TP=-1.5:LRA=11[o]',
  '-map', '[o]', '-ar', '48000', str(cikti)], check=True)
print('tamam:', cikti)
