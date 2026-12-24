import {parseDesign, type Design} from '../model';
import type {Saved} from '../api';

const KEY = 'store-studio-draft';
export interface Draft {design: Design; saved: Saved | null}

export function loadDraft(): Draft | null {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    const design = parseDesign(raw?.design);
    return design ? {design, saved: raw.saved ?? null} : null;
  } catch {
    return null;
  }
}
/** Returns false when the browser refuses (usually too many embedded photos). */
export function storeDraft(d: Draft) {
  try {
    localStorage.setItem(KEY, JSON.stringify(d));
    return true;
  } catch {
    return false;
  }
}
