# Motion Studio

A browser-based motion-graphics editor. Upload your video, drag Apple-style animations and vectors onto it, then move, scale and rotate them on the canvas. Every element keeps animating wherever you put it. Export masters in ProRes or DNxHR, or high-bitrate 4K MP4s for social media and YouTube.

## Run it

You need Node 20+ and, for ProRes/DNxHR, [ffmpeg](https://ffmpeg.org/) on your `PATH` (`brew install ffmpeg`, `sudo apt install ffmpeg`, or `winget install ffmpeg`).

```bash
cd motion-studio
npm install
npm start
```

Open **http://localhost:5181**. `npm start` builds the app and starts the local export server, which stores your original footage and runs ffmpeg.

To work on the code with hot reload, use `npm run dev` and open http://localhost:5180. Vite sends `/api` to the export server on 5181.

### Offline use

Motion Studio makes no internet requests: fonts, the app and all encoding are local. To get a portable copy that runs without internet and without `npm install`, run:

```bash
npm run package
```

This creates `release/motion-studio-offline.zip` (under 0.5 MB). It holds the prebuilt app, the export server and double-click launchers:

- `Start Motion Studio (Mac).command`
- `Start Motion Studio (Windows).bat`
- `start-linux.sh`

Unzip it anywhere and double-click the launcher; your browser opens the app. The only requirements are Node.js, plus ffmpeg for ProRes/DNxHR. In Chrome or Edge you can also use *Install app* in the address bar to get Motion Studio in its own window.

Without the server (or ffmpeg), the editor still works. MP4 export then runs in the browser through WebCodecs, and ProRes/DNxHR are unavailable.

## Workflow

1. **Import your video.** Click *Import media* in the Media tab, or drop a file on the canvas. The first video sets the composition to its exact resolution, frame rate and length. Codecs the browser can't play (ProRes, DNxHR, 10-bit HEVC…) get a high-quality preview proxy. Exports still use your original file.
2. **Add animations.** Click an item in the Animations library to add it at the playhead, or drag it onto the canvas where you want it. You can also add your own SVG, PNG or JPG as vector or image layers.
3. **Arrange.**
   - Drag on the canvas to move. Shift locks the axis; Alt/Option turns off centre snapping.
   - Corner handles scale; the top handle rotates (Shift snaps to 15°).
   - Arrow keys nudge (Shift ×10).
   - The animation is computed from the layer's transform, so it keeps playing wherever you put it.
4. **Time it.** In the timeline:
   - Drag clips to move them; drag their edges to trim.
   - Drag layer names to reorder.
   - Ctrl/⌘-scroll zooms.
5. **Fine-tune in the Inspector.**
   - Text, colours, fonts and every animation parameter.
   - Intro/outro animations (fade, rise, scale, blur, spring and more) and looping behaviours (float, pulse, wiggle, spin).
   - Layer styles: shadow, glow, reflection, motion blur and blend mode.
   - Transform keyframes: click ◆ next to a property to add one at the playhead, and choose its ease. Apple's default curve and springs are included.
6. **Export** (top right).

Projects autosave in the browser. *Save* writes a `.motion.json` you can reopen later; media is relinked from the export server or by picking the files again.

## Auto Edit

**Auto Edit** (toolbar) edits a talking-head video for you, in one of two styles measured from reference creators:

| | Tech HUD (inspired by Herman Huang) | Film editorial (inspired by Sleepy Charlie) |
|---|---|---|
| Pace | ~22 cuts/min, 2 s median shot | ~18 cuts/min, 3 s median shot |
| Jump cuts | hidden by alternating wide / 25% punch-in, extra punch on short emphatic lines | softer 18% reframes, slow push-ins |
| Look | dark, desaturated, neutral-cool, lifted blacks | warm film: amber highlights, saturated, soft roll-off, grain, vignette |
| Graphics | black HUD title/chapter cards, typed checklist beside a 9:16 window, glitch counters, glitch hits | big red condensed words, italic serif captions word by word with red accent words |
| Sound | whoosh / glitch / tick on every graphic | subtle whooshes on titles |

Pick your footage and a style, optionally a title, subtitles and background music, then click *Edit my video*. The editor:

1. **Tightens.** Removes pauses (over 0.3 s / 0.35 s, keeping a short breath), “um/uh”, and sentences you restarted (the clean take is kept).
2. **Paces.** Splits shots longer than ~5.5 s at a natural pause, and cuts faster in the hook.
3. **Reframes.** Changes framing on every cut, zooming towards the detected subject.
4. **Explains.** Reads the transcript for your title, spoken lists (“first… second… third…”), statistics (“91 percent”), topic changes (“now let’s talk about…”), calls to action (“link in the description”) and key lines, and adds the matching graphic, one at a time.
5. **Finishes.** Adds the colour look, sound effects, music ducked under your voice, and a mix normalised to −16 LUFS (what both references, YouTube and Apple target).

The result is an ordinary project: one A-roll layer holding the whole cut list (cut markers on the timeline), plus graphics layers. Change anything. The **Edit report** tab lists every decision with the reason for it; click one to jump there. In the Inspector you can change the look and its strength, the subject point, each shot's zoom or all punch-ins at once, or remove a shot (later layers move up). Undo restores your previous project. [docs/STYLE_ANALYSIS.md](docs/STYLE_ANALYSIS.md) has the measurements behind every rule.

**Transcript.** Graphics need words. Either attach an `.srt`/`.vtt`, or install [whisper.cpp](https://github.com/ggml-org/whisper.cpp) (`brew install whisper-cpp` on Mac) and restart Motion Studio; the dialog then offers a one-time 148 MB model download (English, or any language). Transcription runs on your computer. Without a transcript, cuts, reframes, look and sound still work.

**Quality.** Cuts, punch-ins, the look (as a 3D LUT) and grain are applied by ffmpeg to your untouched original at 10/16-bit in overlay mode. Punch-ins enlarge the picture, so 4K footage stays sharper than 1080p at 125%.

**Limits.** It edits A-roll; it doesn't invent B-roll. Text can't pass behind you (no subject masking). The fonts are open-licence near-matches. The graphics rules only recognise English phrasing, so other languages get cuts, framing, look and sound only.

## Export and quality

| Use | Format | Details |
| --- | --- | --- |
| Mastering / editing | **Apple ProRes 422 HQ** `.mov` | `prores_ks` profile HQ (apch), 10-bit 4:2:2, 24-bit PCM audio |
| Archival master | **Apple ProRes 4444 XQ** `.mov` | profile XQ (ap4x), 4:4:4, optional **alpha** (turn on *Transparent background*) |
| Avid / Resolve | **Avid DNxHR HQX** `.mov` | 10-bit 4:2:2, 24-bit PCM audio |
| YouTube / social | **H.264 MP4** | High profile, `-preset slow`, VBV-capped high bitrate, AAC 320 kb/s, fast-start |
| YouTube / Apple devices | **H.265/HEVC MP4** | 10-bit Main 10, `hvc1` tag (plays in QuickTime/iOS), AAC 320 kb/s |

Resolution can match the source or be set to 4K UHD, DCI 4K, 1440p or 1080p, keeping your aspect ratio. Bitrates default to YouTube's upload guidance plus headroom for sharp graphics, and you can raise them.

### How the original quality is kept

- **Overlay mode** is used automatically when your video is the untouched bottom layer covering the frame. The browser renders *only* the graphics, as RGBA. ffmpeg decodes your original file at its native bit depth and composites the graphics over it in 10-bit 4:4:4 before encoding. Your footage never passes through the browser's 8-bit canvas, and it is never re-scaled unless you choose another resolution.
- **Composite mode** is used when an effect has to process the footage itself: glass refraction, colour grade, transitions, a transformed or trimmed video, and so on. Full frames are rendered and sent to ffmpeg. The export dialog tells you which mode applies and why.
- Vector graphics and text are re-rendered at the export resolution, so a 1080p project exported at 4K has crisp graphics.
- Video frames are decoded frame-accurately for export, not grabbed from a playing `<video>`.
- Output is tagged BT.709. Audio is taken from the source file in sync, including trims and offsets.

Exports are saved to `motion-studio/exports/`, and the dialog also offers a download.

## The animation library

67 presets in 9 categories, built after the Apple motion-design techniques reference (#1–80):

- **Kinetic type**:
  - character and word reveals
  - tracking titles
  - oversized headlines
  - mask reveals
  - 3D perspective and extruded text
  - video inside text
  - number counters
  - kinetic subtitles
  - liquid type
  - lower thirds
- **UI & Glass**:
  - Liquid Glass card and button (with real refraction of what's beneath)
  - floating cards
  - notifications
  - Dynamic-Island pill
  - toggle
  - expanding card
  - cursor demo
  - spatial (visionOS-style) window
- **Shapes & 3D**:
  - shape morphing
  - button and icon morphs
  - repeaters
  - blobs
  - isometric and wireframe objects
  - exploded views
- **Data**: percentage rings, bar charts, line graphs, comparisons, spec callouts.
- **Lines**: trim-path shapes, your own SVG path drawing itself, circuit lines, orbits, HUD.
- **Backgrounds & Light**: gradients, mesh gradients, glowing orbs, volumetric rays, particles, grids, studio sweep.
- **Transitions** (drop one on a cut and it peaks at its midpoint):
  - scale
  - whip pan
  - zoom blur
  - defocus
  - spin
  - wave and displacement
  - pixelate
  - radial and shape wipes
  - dip
  - light sweep
  - push
- **Effects**: film grain, chromatic aberration, bloom, depth of field, colour grade, vignette, letterbox, lens/magnifier.
- **Media**: your video, image and SVG layers. These can also have rounded corners or a macOS-style window frame.

Each preset lists the reference techniques it covers in the Inspector.

**Honest limits.** Techniques that need a real 3D or simulation engine are done in 2.5D (perspective, extrusion, isometric, parallax) or left out: product renders, fluid, cloth and caustics. For those, render in Blender or Cinema 4D, export ProRes 4444 with alpha, and import the result here as a layer.

## Keyboard

| Key | Action |
| --- | --- |
| Space | Play / pause |
| `,` / `.` | Previous / next frame |
| Home / End | Start / end |
| Delete | Delete layer |
| ⌘/Ctrl D | Duplicate layer |
| ⌘/Ctrl Z, ⇧⌘/Ctrl Z | Undo / redo |
| ⌘/Ctrl S | Save project |
| Arrows (⇧ ×10) | Nudge |

## Architecture

```
server/export-server.mjs   media storage + probing (ffprobe), proxies, ffmpeg export jobs
server/analyze.mjs         Auto Edit analysis: speech/pauses, scene cuts, subject position, whisper.cpp
src/auto/                  Auto Edit director, styles, transcript parsing, soundtrack and loudness
src/engine/                project model, keyframes/easing, canvas renderer, media playback, undo
src/presets/               the animation library (each preset = params + draw/process function)
src/export/                export planning (overlay vs composite), frame decoding, encoders
src/components/            Stage (canvas + handles), Timeline, Library, Inspector, Export dialog
```

The editor UI uses the Astryx design system. Rendering is Canvas 2D in composition coordinates. In-browser decoding and encoding use [mediabunny](https://mediabunny.dev/) (WebCodecs).
