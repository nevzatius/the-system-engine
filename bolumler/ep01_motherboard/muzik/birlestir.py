"""Sessiz bölüm videosunu üç müzik versiyonuyla birleştirir (görüntü yeniden kodlanmaz).
Kullanım: python birlestir.py  →  cikti/ep01_motherboard/ep01_bolum_v1_<V>.mp4
"""
import subprocess, pathlib
BURA = pathlib.Path(__file__).resolve().parent
CIKTI = BURA.parents[2] / 'cikti/ep01_motherboard'
SESSIZ = CIKTI / 'ep01_bolum_v1_sessiz.mp4'
for v in ('V1', 'V2', 'V3'):
    hedef = CIKTI / f'ep01_bolum_v1_{v}.mp4'
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(SESSIZ), '-i', str(BURA / f'ep01_{v}.wav'), '-map', '0:v', '-map', '1:a',
                    '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-shortest', str(hedef)], check=True)
    print('tamam:', hedef.name)
