import {strToU8, zipSync, type Zippable} from 'fflate';
import type {LibraryTheme} from '../api';
import {loadShots} from '../media';
import type {Design} from '../model';

/**
 * Builds the theme download in the browser, for the standalone demo.
 * Mirrors inc/pack.php, which does this job on a WordPress site.
 */
interface PackFiles {
  guide: string;
  /** Pictures for the guide in base64, by path inside its folder. One file, so a download is not 60 more requests. */
  pictures: Record<string, string>;
  /** Theme files as text, by path inside the theme. */
  text: Record<string, string>;
  /** Files copied into the theme's app folder, by path beside this page. */
  app: string[];
}

const PHOTO = /^data:image\/(png|jpe?g|webp|gif);base64,(.+)$/i;

async function get(path: string) {
  const res = await fetch(new URL(path, document.baseURI));
  if (!res.ok) throw new Error('The theme files could not be loaded. Check your connection and try again.');
  return res;
}

export async function buildPack(source: Design): Promise<{filename: string; data: Blob}> {
  const files = (await (await get('./pack/files.json')).json()) as PackFiles;
  const name = source.name.replace(/[^\p{L}\p{N} &'-]+/gu, ' ').trim() || 'My store';
  const base = name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9\s-]/g, '').trim().replace(/[\s-]+/g, '-').replace(/^-|-$/g, '');
  const slug = `${base.slice(0, 40) || 'my'}-store`;
  const theme: Zippable = {};
  const put = (path: string, data: Uint8Array, stored = false) => {theme[`${slug}/${path}`] = [data, {level: stored ? 0 : 6}];};

  // Uploaded photos live inside the design; give each its own file.
  const photo = async (ref: string) => {
    const m = PHOTO.exec(ref);
    if (!m) return ref.startsWith('data:') ? '' : ref;
    const bytes = Uint8Array.from(atob(m[2]), c => c.charCodeAt(0));
    const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 12);
    const path = `photos/${hash}.${m[1].toLowerCase().replace('jpeg', 'jpg')}`;
    put(path, bytes, true);
    return `theme-file://${path}`;
  };
  const walk = async (v: unknown): Promise<unknown> => {
    if (typeof v === 'string') return photo(v);
    if (Array.isArray(v)) return Promise.all(v.map(walk));
    if (v && typeof v === 'object') return Object.fromEntries(await Promise.all(Object.entries(v).map(async ([k, x]) => [k, await walk(x)])));
    return v;
  };
  const design = (await walk(source)) as Design;
  design.products = design.products.map(p => ({...p, wooId: undefined, variations: undefined}));
  put('design.json', strToU8(JSON.stringify(design, null, 2)));

  for (const [path, body] of Object.entries(files.text)) {
    put(path, strToU8(path === 'style.css' ? body.replaceAll('{{NAME}}', () => name).replaceAll('{{SLUG}}', slug) : body));
  }
  await Promise.all(files.app.map(async path => put(`app/${path}`, new Uint8Array(await (await get(`./${path}`)).arrayBuffer()), !/\.(js|css)$/.test(path))));
  for (const [file, data] of Object.entries(await loadShots())) put(`app/previews/blocks/${file}`, Uint8Array.from(atob(data), c => c.charCodeAt(0)), true);
  const shot = /^[a-z]+$/.test(design.template) ? `previews/${design.template}.jpg` : '';
  if (files.app.includes(shot)) put('screenshot.jpg', new Uint8Array(await (await get(`./${shot}`)).arrayBuffer()), true);

  return wrap(name, slug, zipSync(theme), files.guide, files.pictures);
}

/** Wraps a ready-made theme from the library, for the standalone demo. */
export async function buildLibraryPack({slug, name}: LibraryTheme): Promise<{filename: string; data: Blob}> {
  const [files, guide, theme] = await Promise.all([
    get('./pack/files.json').then(r => r.json() as Promise<PackFiles>),
    get('./library/guide.html').then(r => r.text()),
    get(`./library/${slug}.zip`).then(r => r.arrayBuffer()),
  ]);
  return wrap(name, slug, new Uint8Array(theme), guide, files.pictures);
}

/** Puts a theme zip in a folder with its guide and the pictures that guide uses. */
function wrap(name: string, slug: string, theme: Uint8Array, guide: string, pictures: PackFiles['pictures']) {
  const html = (s: string) => s.replace(/&/g, '&amp;').replace(/'/g, '&#039;');
  const page = guide.replaceAll('{{NAME}}', () => html(name)).replaceAll('{{ZIP}}', `${slug}.zip`);
  const files: Zippable = {[`${slug}-pack/START-HERE.html`]: strToU8(page)};
  for (const [path, data] of Object.entries(pictures)) {
    if (page.includes(`guide/${path}`)) files[`${slug}-pack/guide/${path}`] = [Uint8Array.from(atob(data), c => c.charCodeAt(0)), {level: 0}];
  }
  files[`${slug}-pack/${slug}.zip`] = [theme, {level: 0}];
  return {filename: `${slug}-pack.zip`, data: new Blob([zipSync(files) as BlobPart], {type: 'application/zip'})};
}

interface Host {use: (name: 'downloads') => Promise<{save: (f: {filename: string; data: Blob}) => Promise<unknown>} | null>}

/** Returns false when the viewer decided not to save. */
export async function savePack({filename, data}: {filename: string; data: Blob}): Promise<boolean> {
  const host = (window as unknown as {claude?: Host}).claude;
  if (host?.use) {
    const downloads = await host.use('downloads');
    if (!downloads) throw new Error('This view cannot save files. Open the demo in a browser, signed in to Claude.');
    try {
      await downloads.save({filename, data});
      return true;
    } catch (e) {
      const code = (e as {code?: string}).code;
      if (code === 'declined') return false;
      throw new Error(code === 'rate_limited' ? 'A save is already open, or there were too many just now. Wait a moment and try again.' : 'The file could not be saved here. Open the demo in a computer browser and try again.', {cause: e});
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(data);
  a.download = filename;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
  return true;
}
