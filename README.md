# The System Engine

A code-driven animation engine for **The System**, a mini-series where the inside of a computer is a living city.
Every shot of Episode 1 (5:46, one continuous camera move, no cuts) is generated from JavaScript with Three.js — no keyframes in a DCC tool.

<p align="center"><img src="docs/demo.gif" alt="Shorts loop: motherboard → city → window portal" width="240"></p>

> Full episode: *(YouTube link coming soon)*

## Features
- **Procedural city on a motherboard** — buildings, streets, signage and crowds laid out on a real scale ladder (1 floor = 0.012 cm), with an occupancy map so nothing overlaps.
- **Continuous camera & episode mode** — scenes are functions of time `t`; the whole episode plays as one timeline (`mod=bolum`), plus a 9:16 Shorts mode (`mod=shorts`).
- **Automated checks** — collision check for the camera path; seamless loop verified (first vs. last frame SSIM 0.92 ≈ consecutive static frames).
- **Deterministic, frame-accurate rendering** — headless Chrome (Puppeteer) steps time frame by frame and pipes JPEGs into FFmpeg; post FX: GTAO, bloom, bokeh, motion blur.
- **Procedural score** — `besteci.py` writes orchestral MIDI from code and renders it with FluidSynth; `sesfx.py` synthesizes ambience/SFX with NumPy.

## Architecture
```
bolumler/ep01_motherboard/sahne.js   scene timeline (what happens at time t)
        │ uses
motor/ortak.js, motor/karakter.js    renderer, post FX, city kit, characters
        │ served by
motor/onizle.mjs  → live preview in the browser (127.0.0.1 only)
motor/kayit.mjs   → Puppeteer frame capture → FFmpeg → MP4
bolumler/ep01_motherboard/muzik/*.py → besteci.py + sesfx.py → WAV → muxed with birlestir.py
```

## Setup
Requirements: Node.js 20+, Google Chrome, FFmpeg, Python 3.10+, FluidSynth (for music).
```bash
npm install
pip install -r requirements.txt
```
Music needs a General MIDI soundfont, e.g. **MuseScore_General.sf3** (MIT). Not included in the repo:
set `SOUNDFONT=/path/to/MuseScore_General.sf3` and, if `fluidsynth` is not on PATH, `FLUIDSYNTH=/path/to/fluidsynth`.
If Chrome is not in a default location, set `CHROME_YOLU`.

## Run
```bash
# live preview → open the printed URL (try &mod=shorts or &mod=bolum)
npm run preview

# render the Shorts loop (17.1 s)
node motor/kayit.mjs --sahne bolumler/ep01_motherboard/index.html --q mod=shorts --w 1080 --h 1920 --sure 17.1 --fps 30 --cikti cikti/shorts.mp4

# music
python bolumler/ep01_motherboard/muzik/shorts.py
```
Code comments and identifiers are in Turkish (`sahne` = scene, `motor` = engine, `kayit` = recording, `besteci` = composer).

## What I learned
Building a timeline-as-code system, keeping a 6-minute shot collision-free, making headless rendering deterministic, and generating music programmatically. Developed with AI pair programming (Claude Code), with every change reviewed and verified on rendered frames.

## License
MIT. Story, characters and episode content © nevzatius.
