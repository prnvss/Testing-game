import {useSyncExternalStore} from 'react';

/** Playhead state kept outside React so 60 fps playback doesn't re-render the whole app. */
class Clock {
  time = 0;
  playing = false;
  private subs = new Set<() => void>();
  private snap = {time: 0, playing: false};

  subscribe = (fn: () => void) => {
    this.subs.add(fn);
    return () => void this.subs.delete(fn);
  };
  get = () => this.snap;

  set(time: number, playing = this.playing) {
    if (time === this.time && playing === this.playing) return;
    this.time = time;
    this.playing = playing;
    this.snap = {time, playing};
    this.subs.forEach(s => s());
  }
}

export const clock = new Clock();

export function useClock() {
  return useSyncExternalStore(clock.subscribe, clock.get);
}

/** Time, but only updates while paused (for heavy panels such as the inspector). */
export function usePausedTime() {
  const s = useSyncExternalStore(clock.subscribe, () => (clock.playing ? -1 : clock.time));
  return s < 0 ? clock.time : s;
}

export function formatTime(t: number, fps: number) {
  const sign = t < 0 ? '-' : '';
  t = Math.abs(t);
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  const f = Math.floor((t - Math.floor(t)) * fps + 1e-6);
  return `${sign}${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}:${String(f).padStart(2, '0')}`;
}
