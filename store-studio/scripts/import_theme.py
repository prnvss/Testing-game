#!/usr/bin/env python3
"""Turns a GPL theme zip into one Store Studio can hand out.

    python3 -I store-studio/scripts/import_theme.py neve path/to/neve.zip

The theme's own code stays as it is. Its photos are swapped for ours, the publisher is set,
and our dashboard (library/tjps) is added. Settings for each theme live in library/themes.json.
Themes whose licence does not cover the whole package are refused.
"""
import datetime, io, json, pathlib, re, sys, zipfile
from PIL import Image, ImageOps

HERE = pathlib.Path(__file__).resolve().parent.parent
LIB, OUT = HERE / 'library', HERE / 'plugin/store-studio/library'
MEDIA = HERE / 'public/media'
SPLIT = re.compile(r'split licen[cs]e|comprised of two parts|envato marketplaces|licensed according to the (terms of your purchased|license purchased)', re.I)
GPL = re.compile(r'gnu general public|gpl', re.I)
JUNK = re.compile(r'(^|/)(__MACOSX|\.DS_Store|\.git)(/|$)')


def stop(why):
    sys.exit(f'Not imported: {why}')


def field(css, name):
    m = re.search(rf'^[ \t*]*{re.escape(name)}\s*:\s*(.+?)\s*$', css, re.M | re.I)
    return m[1] if m else ''


def layers(raw, depth=0):
    """Every zip in the upload: the outer one first, then the zips inside it."""
    z = zipfile.ZipFile(io.BytesIO(raw))
    yield z
    if depth < 1:
        for n in z.namelist():
            if n.lower().endswith('.zip') and not JUNK.search(n):
                try:
                    yield from layers(z.read(n), depth + 1)
                except zipfile.BadZipFile:
                    pass


def find_theme(path, folder):
    found, notices = None, []
    for z in layers(pathlib.Path(path).read_bytes()):
        for n in z.namelist():
            if JUNK.search(n):
                continue
            if re.search(r'(licen[cs]e|licensing)[^/]*\.txt$', n, re.I):
                notices.append((n, z.read(n).decode('utf8', 'replace')))
            if n == f'{folder}/style.css':
                found = z
    if not found:
        stop(f'no theme folder called {folder} in that zip.')
    css = found.read(f'{folder}/style.css').decode('utf8', 'replace')
    for name, text in [('style.css', field(css, 'License')), *notices]:
        if SPLIT.search(text):
            stop(f'{name} says only the PHP is GPL. The CSS, images and design need the seller\'s permission.')
    if not GPL.search(field(css, 'License')):
        stop('style.css does not say the theme is GPL.')
    return found, css


def fit(photo, size, fmt):
    im = ImageOps.fit(Image.open(MEDIA / f'{photo}.webp').convert('RGB'), size, Image.LANCZOS, centering=(.5, .35))
    out = io.BytesIO()
    im.save(out, fmt, **({'quality': 84, 'progressive': True} if fmt == 'JPEG' else {'optimize': True}))
    return out.getvalue()


def main(key, path):
    book = json.loads((LIB / 'themes.json').read_text())
    if key not in book['themes']:
        stop(f'add {key} to library/themes.json first.')
    t, who = book['themes'][key], book['publisher']
    z, css = find_theme(path, t['folder'])
    root = t['folder'] + '/'
    files, notes = {}, []
    for i in z.infolist():
        rel = i.filename[len(root):]
        if not i.filename.startswith(root) or i.is_dir() or JUNK.search(i.filename) or '..' in pathlib.PurePosixPath(rel).parts:
            continue
        if any(rel == r or rel.startswith(r + '/') for r in t['remove']):
            continue
        files[rel] = z.read(i)
    notes += [f'Removed {r}' for r in t['remove']]

    for rel, photo in t['photos'].items():
        old = Image.open(io.BytesIO(files[rel]))
        size = old.size if min(old.size) >= 400 else tuple(s * 2 for s in old.size)
        files[rel] = fit(photo, size, old.format)
        notes.append(f'Replaced the picture {rel}')
    for rel, picture in t.get('logos', {}).items():
        files[rel] = (LIB / picture).read_bytes()
        notes.append(f'Replaced the picture {rel}')
    for rel, old, new in t['edits']:
        body = files[rel].decode('utf8')
        if body.count(old) != 1:
            stop(f'{rel} has changed: expected one "{old[:50]}", found {body.count(old)}.')
        files[rel] = body.replace(old, new).encode()
        notes.append(f'Changed one line in {rel}')

    # Our name goes on the edition; the original author stays credited, as the GPL asks.
    version = field(css, 'Version')
    head_end = css.index('*/')
    head = re.sub(r'^[ \t*]*(Author URI|Theme URI|WordPress Available|Pro Slug|Update URI)\s*:.*\n', '', css[:head_end], flags=re.M | re.I)
    credit = f'{t["blurb"]} An edition of {t["name"]} {version} by {t["by"]}, published by {who} under the GNU GPL.'
    for name, value in [('Theme Name', f'{t["name"]} by {who}'), ('Author', who), ('Description', credit)]:
        head = re.sub(rf'^([ \t*]*{name}\s*:).*$', lambda m: f'{m[1]} {value}', head, count=1, flags=re.M | re.I)
    head = head.rstrip() + '\nUpdate URI: false\n'
    files['style.css'] = (head + css[head_end:]).encode()

    files['functions.php'] = files['functions.php'].rstrip().removesuffix(b'?>').rstrip() + b"\n\n// Added by TJ Frames x PS Websites: the My website screen.\nrequire_once get_template_directory() . '/tjps/setup.php';\n"
    notes += ['Changed the name, author and description in style.css', 'Added one line at the end of functions.php', 'Added the tjps folder']

    starter = (LIB / f'starters/{key}.php').read_text()
    files['tjps/starter.php'] = starter.encode()
    for f in sorted((LIB / 'tjps').iterdir()):
        files[f'tjps/{f.name}'] = f.read_bytes()
    for photo in sorted(set(re.findall(r"photo:([a-z0-9-]+)", starter))):
        files[f'tjps/photos/{photo}.webp'] = (MEDIA / f'{photo}.webp').read_bytes()
    files['tjps/theme.json'] = json.dumps({'name': t['name'], 'by': t['by'], 'version': version, 'publisher': who, 'css': t.get('css', '')}).encode()
    files['tjps/CHANGES.txt'] = (f'{t["name"]} {version} is copyright {t["by"]} and is distributed under the GNU General Public License, version 2 or later.\n'
        f'This edition was changed by {who} on {datetime.date.today():%d %B %Y}:\n\n' + '\n'.join(f'- {n}' for n in notes)
        + '\n\nSample photos are from Pexels, under the Pexels licence: https://www.pexels.com/license/\n').encode()
    if not any(re.fullmatch(r'(LICENSE|license|GPL)(\.txt)?', f) for f in files):
        files['LICENSE.txt'] = (LIB / 'GPL-2.0.txt').read_bytes()

    OUT.mkdir(parents=True, exist_ok=True)
    shot = LIB / f'shots/{key}.jpg'
    if shot.exists():
        files.pop('screenshot.png', None)
        files['screenshot.jpg'] = shot.read_bytes()
        (OUT / f'{t["slug"]}.jpg').write_bytes(shot.read_bytes())
    with zipfile.ZipFile(OUT / f'{t["slug"]}.zip', 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as out:
        for rel in sorted(files):
            out.writestr(zipfile.ZipInfo(f'{t["slug"]}/{rel}', (2026, 1, 1, 0, 0, 0)), files[rel], zipfile.ZIP_DEFLATED)

    index = OUT / 'index.json'
    rows = {r['slug']: r for r in json.loads(index.read_text())} if index.exists() else {}
    rows[t['slug']] = {'slug': t['slug'], 'name': t['name'], 'by': t['by'], 'version': version, 'blurb': t['blurb'], 'suits': t['suits']}
    order = [x['slug'] for x in book['themes'].values()]
    index.write_text(json.dumps([rows[s] for s in order if s in rows], indent=2) + '\n')
    print(f'{t["slug"]}.zip: {len(files)} files, {(OUT / (t["slug"] + ".zip")).stat().st_size / 1e6:.1f} MB')


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(*sys.argv[1:])
