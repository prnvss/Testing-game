import {useCallback, useEffect, useRef, useState} from 'react';
import type {Design} from '../model';

/** Design state with undo. Quick edits sharing a `key` (typing, dragging a slider) collapse into one step. */
export function useDesign(initial: Design) {
  const [state, setState] = useState({past: [] as Design[], now: initial, next: [] as Design[]});
  const last = useRef({key: '', at: 0});
  const update = useCallback((fn: (d: Design) => Design, key = '') => {
    const t = Date.now();
    const merge = !!key && key === last.current.key && t - last.current.at < 900;
    last.current = {key, at: t};
    setState(s => {
      const now = fn(s.now);
      return now === s.now ? s : {past: merge ? s.past : [...s.past.slice(-79), s.now], now, next: []};
    });
  }, []);
  const undo = useCallback(() => {
    last.current.key = '';
    setState(s => s.past.length ? {past: s.past.slice(0, -1), now: s.past[s.past.length - 1], next: [s.now, ...s.next]} : s);
  }, []);
  const redo = useCallback(() => {
    last.current.key = '';
    setState(s => s.next.length ? {past: [...s.past, s.now], now: s.next[0], next: s.next.slice(1)} : s);
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.composedPath()[0] as HTMLElement;
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'z' || /^(INPUT|TEXTAREA)$/.test(el.tagName) || el.isContentEditable) return;
      e.preventDefault();
      if (e.shiftKey) redo();
      else undo();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [undo, redo]);
  return {design: state.now, update, undo, redo, canUndo: state.past.length > 0, canRedo: state.next.length > 0};
}
export type Update = ReturnType<typeof useDesign>['update'];
