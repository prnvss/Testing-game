/**
 * Open-licence fonts bundled with the app (OFL), so styled graphics look the
 * same everywhere and work offline. Near-matches for the reference styles:
 *   editorial – Instrument Serif (italic serif captions, film-diary style)
 *   condensed – Anton (heavy condensed caps: statements, big words)
 *   extended  – Archivo, expanded width (HUD checklists and titles)
 *   code      – JetBrains Mono (tiny HUD labels)
 */
import '@fontsource/instrument-serif/latin-400.css';
import '@fontsource/instrument-serif/latin-400-italic.css';
import '@fontsource/anton/latin-400.css';
import '@fontsource-variable/archivo/wdth.css';
import '@fontsource/jetbrains-mono/latin-400.css';
import '@fontsource/jetbrains-mono/latin-700.css';

export const EDITORIAL = '"Instrument Serif", "New York", Georgia, serif';
export const CONDENSED = 'Anton, "Impact", "Arial Narrow", sans-serif';
export const EXTENDED = '"Archivo Variable", "Helvetica Neue", Arial, sans-serif';
export const CODE = '"JetBrains Mono", "SF Mono", ui-monospace, Menlo, monospace';

const FACES = [
  `italic 400 40px ${EDITORIAL}`,
  `400 40px ${EDITORIAL}`,
  `400 40px ${CONDENSED}`,
  `800 expanded 40px ${EXTENDED}`,
  `400 expanded 40px ${EXTENDED}`,
  `400 40px ${CODE}`,
  `700 40px ${CODE}`,
];

let ready: Promise<void> | null = null;
/** Loads every bundled face (call before rendering an export). */
export function ensureFonts() {
  if (!ready && typeof document !== 'undefined' && document.fonts)
    ready = Promise.all(FACES.map(f => document.fonts.load(f).catch(() => []))).then(() => undefined);
  return ready ?? Promise.resolve();
}
