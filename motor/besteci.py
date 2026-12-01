"""The System — besteci motoru.
Notalar SANİYE cinsinden yazılır (görüntüye göre besteleme). MIDI'ye çevrilir, FluidSynth + MuseScore_General (MIT)
ses bankasıyla gerçek çalgı örnekleriyle seslendirilir. Yeni paket gerektirmez (yalnızca standart kütüphane).
Kullanım:
    b = Beste()
    kl = b.parca('klarnet', 71)          # GM program numarası
    kl.nota(37.5, 'A4', .27, 90)          # saniye, nota, süre (sn), şiddet
    b.yaz('cikti.mid'); b.seslendir('cikti.mid', 'cikti.wav')
"""
import struct, subprocess, os, pathlib

KOK = pathlib.Path(__file__).resolve().parents[1]                     # repo kökü
FS = pathlib.Path(os.environ.get('FLUIDSYNTH', 'fluidsynth'))          # PATH'te ya da FLUIDSYNTH ortam değişkeni
SF = pathlib.Path(os.environ.get('SOUNDFONT', KOK / 'araclar/MuseScore_General.sf3'))
PPQ, TEMPO_US = 480, 500000                                          # 1 sn = 960 tik
TIK = PPQ * 1_000_000 / TEMPO_US
ADLAR = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}

def midi_no(n):
    """'C4' = 60, 'F#5', 'Bb3' … ya da doğrudan sayı."""
    if isinstance(n, (int, float)): return int(n)
    ad, i = ADLAR[n[0].upper()], 1
    while i < len(n) and n[i] in '#b': ad += 1 if n[i] == '#' else -1; i += 1
    return 12 * (int(n[i:]) + 1) + ad

def _vlq(x):
    b = [x & 0x7F]; x >>= 7
    while x: b.append((x & 0x7F) | 0x80); x >>= 7
    return bytes(reversed(b))

class Parca:
    def __init__(self, ad, kanal, program):
        self.ad, self.kanal, self.olay = ad, kanal, []
        if program is not None: self.olay.append((0, 0, bytes([0xC0 | kanal, program])))
    def _ekle(self, t, oncelik, veri): self.olay.append((max(0, round(t * TIK)), oncelik, veri))
    def nota(self, t, nota, sure, siddet=90):
        n = midi_no(nota); v = max(1, min(127, int(siddet)))
        self._ekle(t, 2, bytes([0x90 | self.kanal, n, v])); self._ekle(t + max(.02, sure), 1, bytes([0x80 | self.kanal, n, 0]))
    def akor(self, t, notalar, sure, siddet=90, arpej=0.0):
        for i, n in enumerate(notalar): self.nota(t + i * arpej, n, sure, siddet)
    def cc(self, t, no, deger): self._ekle(t, 0, bytes([0xB0 | self.kanal, no, max(0, min(127, int(deger)))]))
    def kabar(self, t0, t1, a, b, adim=.05):                          # ifade (CC11) eğrisi: yaylıların kabarıp sönmesi
        n = max(1, int((t1 - t0) / adim))
        for i in range(n + 1): self.cc(t0 + (t1 - t0) * i / n, 11, a + (b - a) * i / n)
    def buk(self, t, deger):                                         # perde bükme −1..1 (±2 yarım ses varsayılan)
        v = int(8192 + max(-1, min(1, deger)) * 8191); self._ekle(t, 0, bytes([0xE0 | self.kanal, v & 0x7F, v >> 7]))
    def kay(self, t0, t1, a, b, adim=.01):                            # kayan perde (kayan düdük, trombon)
        n = max(1, int((t1 - t0) / adim))
        for i in range(n + 1): self.buk(t0 + (t1 - t0) * i / n, a + (b - a) * i / n)

class Beste:
    def __init__(self): self.parcalar, self._kanal = [], 0
    def parca(self, ad, program, davul=False, buk_araligi=2):
        if davul: k = 9
        else:
            k = self._kanal; self._kanal += 1
            if self._kanal == 9: self._kanal += 1
            if k >= 16: raise ValueError('kanal bitti')
        p = Parca(ad, k, None if davul else program)
        if not davul and buk_araligi != 2:                           # RPN 0: perde bükme aralığı
            for no, d in ((101, 0), (100, 0), (6, buk_araligi), (38, 0)): p.cc(0, no, d)
        p.cc(0, 7, 110); p.cc(0, 11, 110); self.parcalar.append(p); return p
    def yaz(self, yol):
        izler = [b'\x00\xFF\x51\x03' + TEMPO_US.to_bytes(3, 'big') + b'\x00\xFF\x2F\x00']
        for p in self.parcalar:
            onceki, govde = 0, b''
            for tik, _, veri in sorted(p.olay, key=lambda e: (e[0], e[1])):
                govde += _vlq(tik - onceki) + veri; onceki = tik
            ad = p.ad.encode('utf-8')[:60]
            izler.append(b'\x00\xFF\x03' + _vlq(len(ad)) + ad + govde + b'\x00\xFF\x2F\x00')
        with open(yol, 'wb') as f:
            f.write(b'MThd' + struct.pack('>IHHH', 6, 1, len(izler), PPQ))
            for iz in izler: f.write(b'MTrk' + struct.pack('>I', len(iz)) + iz)
    def seslendir(self, mid, wav, kazanc=.55):
        subprocess.run([str(FS), '-ni', '-q', '-g', str(kazanc), '-r', '48000', '-o', 'synth.reverb.active=1', '-o', 'synth.reverb.room-size=0.62',
                        '-o', 'synth.reverb.level=0.55', '-o', 'synth.chorus.active=0', '-F', str(wav), str(SF), str(mid)], check=True)

# GM program numaraları (0 tabanlı)
GM = dict(piyano=0, celesta=8, glokenspil=9, muzik_kutusu=10, ksilofon=13, tup_can=14, keman=40, viyola=41, cello=42, kontrbas=43,
          tremolo=44, pizzicato=45, arp=46, timpani=47, yaylilar=48, yaylilar_yavas=49, trompet=56, trombon=57, tuba=58, sordinli_trompet=59,
          korno=60, pirinc=61, obua=68, fagot=70, klarnet=71, pikolo=72, flut=73, islik=78)
# GM davul notaları
DAVUL = dict(yan_cubuk=37, trampet=38, el_cirpma=39, ziller=49, ride=51, tahta_blok_ince=76, tahta_blok_kalin=77, kastanyet=85, ucgen=81)
