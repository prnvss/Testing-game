import {LOOK_FILM, LOOK_STUDIO} from '../engine/look';
import type {Look} from '../engine/types';

/**
 * Editing styles, measured from the reference videos (docs/STYLE_ANALYSIS.md).
 * Every number here has a reason there; the director explains its decisions
 * with the `why` strings.
 */
export interface EditStyle {
  id: 'herman' | 'charlie';
  name: string;
  inspiredBy: string;
  summary: string;
  /** Pauses longer than this are removed (s). */
  gapCut: number;
  /** Breath kept before / after speech at a cut (s). */
  padPre: number;
  padPost: number;
  /** Longest shot before a reframe (s), and in the hook. */
  maxShot: number;
  hookMaxShot: number;
  minShot: number;
  /** Framings alternated on every cut. */
  zoomWide: number;
  zoomTight: number;
  /** Extra-tight punch for a short emphatic line. */
  zoomPunch: number;
  /** Every Nth wide shot becomes a slow push-in (0 = never). */
  pushEvery: number;
  pushAmount: number;
  look: Look;
  vignette: number;
  graphics: 'hud' | 'editorial';
  /** Seconds between emphasis captions (editorial) or statement cards (hud). */
  captionEvery: number;
  glitch: boolean;
  why: {pause: string; reframe: string; punch: string; push: string; look: string; title: string; list: string; number: string; chapter: string; cta: string; emphasis: string; sound: string; filler: string; retake: string};
}

export const STYLES: EditStyle[] = [
  {
    id: 'herman',
    name: 'Tech HUD — fast and punchy',
    inspiredBy: 'Herman Huang',
    summary: '22 cuts/min, 2 s median shot, hard punch-ins on every cut, dark neutral grade, black HUD cards with red accents, glitch hits.',
    gapCut: 0.3,
    padPre: 0.06,
    padPost: 0.1,
    maxShot: 5.5,
    hookMaxShot: 3.2,
    minShot: 1.0,
    zoomWide: 1,
    zoomTight: 1.25,
    zoomPunch: 1.42,
    pushEvery: 0,
    pushAmount: 0,
    look: LOOK_STUDIO,
    vignette: 0,
    graphics: 'hud',
    captionEvery: 45,
    glitch: true,
    why: {
      pause: 'Pause over 0.3 s removed: the reference cuts every gap (only 4 pauses survive in 8 minutes), so the voice never stops.',
      reframe: 'Shot over 5.5 s split and reframed: the reference never holds a framing longer than ~5 s (median 2.1 s).',
      punch: 'Jump cut hidden by alternating wide / 25% punch-in: changing framing on every cut is what makes jump cuts feel intentional.',
      push: '',
      look: 'Studio look: darker, desaturated (saturation ≈4 on a 0–100 scale), neutral-cool, lifted blacks — matches the measured grade.',
      title: 'Title card after the hook line: the reference opens on the hook, then cuts to a full-screen HUD title with a glitch hit.',
      list: 'Spoken list turned into on-screen structure: level-select cards / a typed checklist make the steps scannable.',
      number: 'Spoken statistic shown as an animated counter: numbers are easier to remember when you see them count up.',
      chapter: 'Topic change marked with a full-screen card: a visual reset tells the viewer a new section started.',
      cta: 'Call to action reinforced on screen.',
      emphasis: 'Short punchy line made into a statement card for rhythm.',
      sound: 'Whoosh / glitch / tick sounds on graphics, like the reference, so every visual change has an audible accent.',
      filler: 'Filler word removed.',
      retake: 'Restarted sentence removed (the speaker said it again right after); the clean take is kept.',
    },
  },
  {
    id: 'charlie',
    name: 'Film editorial — warm and calm',
    inspiredBy: 'Sleepy Charlie',
    summary: '18 cuts/min, 3 s median shot, gentle reframes and slow pushes, warm saturated film look with grain and vignette, serif captions with red accent words.',
    gapCut: 0.35,
    padPre: 0.1,
    padPost: 0.16,
    maxShot: 6.5,
    hookMaxShot: 4,
    minShot: 1.3,
    zoomWide: 1,
    zoomTight: 1.18,
    zoomPunch: 1.3,
    pushEvery: 3,
    pushAmount: 0.06,
    look: LOOK_FILM,
    vignette: 0.38,
    graphics: 'editorial',
    captionEvery: 9,
    glitch: false,
    why: {
      pause: 'Pause over 0.35 s removed with a little breath kept: the reference is tight but lets sentences land.',
      reframe: 'Long shot split and reframed: the reference holds framings ~3 s (rarely over 6 s).',
      punch: 'Jump cut hidden by a softer 18% reframe: gentler than a hard punch, in keeping with the calm pacing.',
      push: 'Slow push-in on a wide shot: adds movement to static talking-head footage without a cut.',
      look: 'Film look: warm highlights, teal-ish shadows, saturated, soft roll-off and grain — the measured grade is warm (V 133) and colourful (saturation 14).',
      title: 'Title in large red type, like the reference’s big-word title cards.',
      list: 'List items appear as serif words beside the speaker, word by word as they are said.',
      number: 'Statistic shown as a large serif number counting up.',
      chapter: 'New topic marked with a big red word.',
      cta: 'Call to action shown as a caption.',
      emphasis: 'Key sentence written on screen in serif type with the stressed word in red, timed to the voice.',
      sound: 'Soft whooshes on titles only: the reference keeps sound design subtle.',
      filler: 'Filler word removed.',
      retake: 'Restarted sentence removed; the clean take is kept.',
    },
  },
];

export const getStyle = (id: string) => STYLES.find(s => s.id === id) ?? STYLES[0];
