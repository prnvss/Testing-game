import {useCallback, useRef, useState} from 'react';
import type {Project} from './types';

const LIMIT = 200;

/**
 * Project state with undo/redo. `update(fn, {coalesce})` lets continuous drags
 * collapse into a single undo step.
 */
export function useProjectStore(initial: () => Project) {
  const [project, setProject] = useState<Project>(initial);
  const past = useRef<Project[]>([]);
  const future = useRef<Project[]>([]);
  const lastKey = useRef<string | null>(null);
  const lastAt = useRef(0);
  const [, force] = useState(0);

  const update = useCallback((fn: (p: Project) => Project, opts?: {coalesce?: string}) => {
    setProject(prev => {
      const next = fn(prev);
      if (next === prev) return prev;
      const now = performance.now();
      const merge = opts?.coalesce && opts.coalesce === lastKey.current && now - lastAt.current < 1500;
      if (!merge) {
        past.current.push(prev);
        if (past.current.length > LIMIT) past.current.shift();
      }
      lastKey.current = opts?.coalesce ?? null;
      lastAt.current = now;
      future.current = [];
      return next;
    });
    force(n => n + 1);
  }, []);

  const endGesture = useCallback(() => {
    lastKey.current = null;
  }, []);

  const undo = useCallback(() => {
    setProject(cur => {
      const prev = past.current.pop();
      if (!prev) return cur;
      future.current.push(cur);
      return prev;
    });
    lastKey.current = null;
    force(n => n + 1);
  }, []);

  const redo = useCallback(() => {
    setProject(cur => {
      const next = future.current.pop();
      if (!next) return cur;
      past.current.push(cur);
      return next;
    });
    lastKey.current = null;
    force(n => n + 1);
  }, []);

  const replace = useCallback((p: Project) => {
    past.current = [];
    future.current = [];
    setProject(p);
    force(n => n + 1);
  }, []);

  return {project, update, undo, redo, replace, endGesture, canUndo: past.current.length > 0, canRedo: future.current.length > 0};
}
