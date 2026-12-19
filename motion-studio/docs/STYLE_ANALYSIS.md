# Reference style analysis

This is the evidence the Auto Edit engine is built on. I analysed three reference videos frame by frame and measured them with ffmpeg:

| Video | Creator | Length |
| --- | --- | --- |
| *How to Edit ANY Video Like You've Done it 1,000 Times* | Herman Huang | 8:23 |
| *Building My Dream Setup for Pro Video Editing in 2027* | Herman Huang | 17:16 |
| *How to MASTER the FILM LOOK as a beginner* | Sleepy Charlie | 1:44 |

Measurements:

- Cut detection: `select='gt(scene,0.25)'`
- Pauses: `silencedetect -35 dB / 0.25 s`
- Loudness: `ebur128`
- Grade: `signalstats`
- Visual analysis: contact sheets every 2.5–8 s, plus full-size frames of the graphics

## Measured numbers

| | Herman (edit video) | Herman (setup video) | Sleepy Charlie |
| --- | --- | --- | --- |
| Cuts per minute | 22.7 | 21.3 | 17.9 |
| Median shot | 2.1 s | 2.6 s | 3.1 s |
| 10th–90th percentile shot | 0.5–5.4 s | 0.9–5.1 s | 1.1–4.9 s |
| Longest shot | 15.8 s | 11.8 s | 8.6 s |
| Cuts in first 30 s / 60 s | 14 / 26 | 13 / 40 | 12 / 20 |
| Pauses ≥ 0.25 s in the whole video | 4 | 26 (mostly one demo section) | 1 |
| Integrated loudness | −16.1 LUFS | −16.2 LUFS | −15.9 LUFS |
| Average luma (0–255) | 57 | 73 | 71 |
| Black / white point (10% / 90%) | 26 / 114 | 34 / 130 | 35 / 136 |
| Saturation (signalstats) | 4.6 | 3.9 | 14.1 |
| Chroma bias (U / V, 128 = neutral) | 128.6 / 127.8 (neutral-cool) | 129.9 / 126.9 (cool) | 118.9 / 132.8 (warm amber) |

### What the numbers mean for the engine

1. **No dead air.** Both creators remove essentially every pause: 1–4 pauses in a whole video. Music plays under the voice the whole time, so the soundtrack never drops to silence.
   **Engine:** cut every pause longer than about 0.3 s, leaving a short breath on each side (Herman 0.06 s, Charlie 0.1 s) so words don't clip.
2. **A cut every 2–3 seconds.** Medians are 2.1–3.1 s, and shots rarely last longer than 5 s (90th percentile).
   **Engine:** a shot longer than the style's maximum (Herman 5.5 s, Charlie 6.5 s) is split at the nearest word gap with a framing change.
3. **The hook is cut faster.** The first 30–60 s has up to twice the cut density of the rest.
   **Engine:** in the first 20% of the video (40 s at most), the target shot length is shortened.
4. **Mastered to −16 LUFS.** All three measure within 0.3 LU of −16. YouTube normalises to −14, so −16 leaves headroom.
   **Engine:** exports are loudness-normalised to −16 LUFS integrated, −1.5 dBTP.
5. **Grade.**
   - Herman: low-key and almost monochrome, with saturation about a third of Charlie's, neutral to cool, and lifted blacks (≈26 rather than 16) with soft highlights.
   - Charlie: warm amber (U < 128, V > 128), three times the saturation, with lifted blacks and low contrast, which is the film look the video teaches.
   - **Engine:** each style ships a matching 3D LUT ("look").

## Herman Huang: "studio HUD" style

**Footage and cutting**
- Talking head at a desk, with medium-wide and tight framings alternating at cuts. His own timeline, visible at 0:25 in the editing video, shows multicam clips labelled `[MC1]` and `[MC2]`.
  - **Engine:** with a single camera, jump cuts alternate between 1.0× and about 1.25× framing centred on the subject. A jump cut that keeps the same framing reads as a mistake; changing the framing by 20% or more reads as a deliberate cut.
- Heavy B-roll: hands, products, screen recordings and macro screen text. B-roll can't be generated from your footage, so the engine uses full-screen graphics in its place where the transcript calls for them.

**Graphics**, all on black with a thin grid, red corner squares and tiny red mono labels such as `[ EX 1/8 ]`:
- **Level-select chapter card.** Five "LEVEL" cards with stencil numerals; the current chapter's card turns red. It is shown at every section change, so viewers always know where they are in the video.
- **Checklist screen.** A 9:16 phone or window frame on the left, and on the right `+ JUMP CUT`, `+ PUNCHY CAPTIONS` typed on line by line with a cursor, in bold extended caps.
- **Product or keyword title.** A huge condensed metallic word (e.g. `E7 PLUS MAX`) with small spec lines (`BRAND: …`, `LOAD CAPACITY 660 LBS`).
- **Retro OS / CRT windows** with chromatic glow (`SKILL GAP`, `CHEAT CODE`), framed clips on black with a white title bar, and split screens with tiny mono labels (`FAN [OFF]` / `FAN [ON]`).
- **Highlighter** over a key phrase in documents.

**Typography:** bold extended grotesk caps for checklists and titles; condensed heavy caps for big statements (`WINNING ISN'T FOR EVERYONE.`); a monospace for tiny labels. Accent colour: red (#E5262A) only.

**Captions:** none on the talking head. Words appear as designed graphics, not subtitles.

**Transitions:** hard cuts, plus short glitch/CRT flashes going into graphics.

## Sleepy Charlie: "film diary" style

**Footage:**
- Cinematic B-roll and many angles: macro close-ups, fisheye, top-down, clones of himself.
- 4:3 frame (960×720).
- Comedic timing: a cut lands on the punchline.

**Typography:**
- An **elegant italic serif**, white or red, placed in negative space next to the subject, with no box or shadow.
- Phrases build **word by word** ("You know" → "You know what, don't care.").
- **Big condensed red caps** for emphasis (`SEXY AS FUDGE`, `THE FILM LOOK`), and an off-white condensed `LINK IN DESCRIPTION` end card.
- Occasionally tiny centred subtitles ("I made a LUT").
- Script-style labels on comparison shots (`S-Log3` → `Cinecell`).

**Graphics:**
- Screen recordings as floating windows composited into scenes.
- CRT/pixel-grid overlay on a close-up.
- A product on a flat sage background with thin white line icons.

**Grade:** warm amber highlights, green-teal shadows, lifted blacks, soft contrast, with grain and halation (film emulation).

**Transitions:** hard cuts; jokes land on the cut.

## What the engine does with your footage, and why

| Pass | Herman style | Charlie style | Why (from the measurements above) |
| --- | --- | --- | --- |
| Pause removal | cut gaps > 0.3 s, 0.06 s breath | cut gaps > 0.35 s, 0.1 s breath | ≤ 4 pauses per video in the references |
| Retakes and fillers | drop "um/uh" and restarted sentences | same | the references have no restarts or fillers |
| Pacing | max shot 5.5 s, faster hook | max shot 6.5 s, faster hook | p90 shot ≈ 5 s, hook has 2× cut density |
| Framing | alternate 1.0× / 1.25× punch-ins on the subject | alternate 1.0× / 1.18×, occasional slow push | simulated multicam, matching his `[MC1]`/`[MC2]` |
| Opening title | HUD title card with red label | italic serif title over the first shot | both open on a titled frame within 5 s |
| Chapters | level-select card, current item red | big condensed red word | section markers in both |
| Lists | typed `+ ITEM` checklist screen | word-by-word serif list | Herman's `+ JUMP CUT` screens |
| Numbers | red glitch counter (`91%`) | serif counter | `91%` screen at 0:50 |
| Emphasis | condensed statement card | big red condensed caps | `WINNING ISN'T…` / `SEXY AS FUDGE` |
| Captions | off on the talking head (optional tiny subtitles) | punchy asides only, word by word, in negative space | neither burns in full subtitles |
| Call to action | HUD end card | `LINK IN DESCRIPTION` | both end on a CTA |
| Grade | low-key, desaturated, cool | warm film emulation + grain | signalstats numbers above |
| Sound | music bed under voice, SFX on graphics, −16 LUFS | music bed, −16 LUFS | no silences; −16 LUFS measured |

## Limitations

- B-roll can't be shot for you. The engine uses graphics and punch-ins where the references cut to B-roll, and you can drop your own B-roll onto the timeline afterwards.
- Placing text *behind* a person (seen in Charlie's video) needs subject segmentation, so text goes in the free space beside the subject.
- Fonts are open-licence near-matches, bundled for offline use: Instrument Serif (italic serif), Anton (condensed caps), Archivo Expanded (extended caps), JetBrains Mono (labels). Neither creator's exact fonts are known or included.
