/** Client for the local Motion Studio export server (server/export-server.mjs). */

export interface ServerProbe {
  width: number;
  height: number;
  fps: number;
  duration: number;
  codec: string | null;
  pixFmt: string | null;
  bitDepth: number;
  hasAudio: boolean;
}

export interface Health {
  ok: boolean;
  ffmpeg: {ok: boolean; version: string | null; encoders: Record<string, boolean>};
  exportDir: string;
}

const BASE = '';

class ServerClient {
  connected = false;
  health: Health | null = null;
  private listeners = new Set<() => void>();

  subscribe(fn: () => void) {
    this.listeners.add(fn);
    return () => void this.listeners.delete(fn);
  }

  async check() {
    try {
      const r = await fetch(`${BASE}/api/health`, {cache: 'no-store'});
      if (!r.ok) throw new Error();
      this.health = await r.json();
      this.connected = Boolean(this.health?.ok);
    } catch {
      this.connected = false;
      this.health = null;
    }
    this.listeners.forEach(l => l());
    return this.connected;
  }

  async upload(file: Blob & {name?: string}): Promise<{id: string; probe: ServerProbe | null}> {
    const r = await fetch(`${BASE}/api/media?name=${encodeURIComponent(file.name ?? 'media')}`, {method: 'POST', body: file});
    if (!r.ok) throw new Error(await r.text());
    return r.json();
  }

  async info(id: string) {
    const r = await fetch(`${BASE}/api/media/${id}`);
    return r.ok ? r.json() : null;
  }

  originalUrl(id: string) {
    return `${BASE}/api/media/${id}/original`;
  }

  async proxy(id: string): Promise<string> {
    const r = await fetch(`${BASE}/api/media/${id}/proxy`, {method: 'POST'});
    if (!r.ok) throw new Error((await r.json()).error ?? 'proxy failed');
    return `${BASE}${(await r.json()).url}`;
  }

  async start(body: unknown): Promise<{jobId: string; file: string; mode: string}> {
    const r = await fetch(`${BASE}/api/export/start`, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)});
    const j = await r.json();
    if (!r.ok) throw new Error(j.error);
    return j;
  }

  /** Upload one raw RGBA frame. A Blob body uploads several times faster than a typed array in Chrome. */
  async frame(jobId: string, data: Uint8ClampedArray, index: number) {
    const body = new Blob([data as Uint8ClampedArray<ArrayBuffer>], {type: 'application/octet-stream'});
    const r = await fetch(`${BASE}/api/export/${jobId}/frame?i=${index}`, {method: 'POST', body});
    if (!r.ok) throw new Error((await r.json().catch(() => ({error: r.statusText}))).error);
  }

  async finish(jobId: string): Promise<{file: string; path: string; size: number; url: string}> {
    const r = await fetch(`${BASE}/api/export/${jobId}/finish`, {method: 'POST'});
    const j = await r.json();
    if (!r.ok) throw new Error(j.error);
    return {...j, url: `${BASE}${j.url}`};
  }

  async cancel(jobId: string) {
    await fetch(`${BASE}/api/export/${jobId}/cancel`, {method: 'POST'}).catch(() => {});
  }
}

export const server = new ServerClient();
