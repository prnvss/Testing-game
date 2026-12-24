import {useState} from 'react';
import {wp, type Saved} from '../api';
import {parseDesign, type Design} from '../model';
import {TEMPLATES} from '../templates';
import {loadDraft} from './drafts';
import {Editor} from './Editor';
import {Gallery} from './Gallery';

export function App() {
  const [open, setOpen] = useState<{design: Design; saved: Saved | null; key: number} | null>(() =>
    wp?.mode === 'theme' ? {design: parseDesign(wp.design) ?? TEMPLATES[0].make(), saved: null, key: 0} : null);
  const draft = open ? null : loadDraft();
  if (open) return <Editor key={open.key} initial={open.design} saved={open.saved} onExit={wp?.mode === 'theme' ? undefined : () => setOpen(null)} />;
  return (
    <Gallery
      draft={draft?.design.name ?? ''}
      onPick={d => setOpen(d ? {design: d, saved: null, key: Date.now()} : draft && {...draft, key: Date.now()})}
    />
  );
}
