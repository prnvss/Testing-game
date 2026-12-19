import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {Download, FolderOpen, Grid3x3, Redo2, Save, Sparkles, Undo2, Upload, Clapperboard, Wand2, SlidersHorizontal, ListChecks} from 'lucide-react';
import {Tab, TabList} from '@astryxdesign/core/TabList';
import {Badge} from '@astryxdesign/core/Badge';
import {Banner} from '@astryxdesign/core/Banner';
import {Button} from '@astryxdesign/core/Button';
import {Heading} from '@astryxdesign/core/Heading';
import {Icon} from '@astryxdesign/core/Icon';
import {IconButton} from '@astryxdesign/core/IconButton';
import {Layout, LayoutContent, LayoutHeader, LayoutPanel, StackItem, VStack} from '@astryxdesign/core/Layout';
import {Selector} from '@astryxdesign/core/Selector';
import {ToggleButton} from '@astryxdesign/core/ToggleButton';
import {Toolbar} from '@astryxdesign/core/Toolbar';
import {AutoEditDialog} from './components/AutoEditDialog';
import {EditReport} from './components/EditReport';
import {ExportDialog} from './components/ExportDialog';
import {Inspector} from './components/Inspector';
import {Library} from './components/Library';
import {Stage} from './components/Stage';
import {Timeline} from './components/Timeline';
import {clock} from './engine/clock';
import {buildDemo} from './engine/demo';
import {mapLayer, setPropAt} from './engine/edit';
import {importFile, MediaPool, rehydrateAsset, rehydrateFromServer} from './engine/media';
import {contentEnd, createLayer, newProject} from './engine/project';
import {uid} from './engine/random';
import {useProjectStore} from './engine/store';
import type {MediaAsset, Project} from './engine/types';
import {server} from './export/server';
import {getPreset} from './presets';

const AUTOSAVE = 'motion-studio-autosave-v1';

const serialise = (p: Project) => JSON.stringify({...p, assets: p.assets.map(a => ({...a, url: ''}))});

function loadAutosave(): {project: Project; missing: MediaAsset[]} | null {
  try {
    const raw = localStorage.getItem(AUTOSAVE);
    if (!raw) return null;
    const p = JSON.parse(raw) as Project;
    if (p.version !== 1) return null;
    return {project: p, missing: p.assets};
  } catch {
    return null;
  }
}

export default function App() {
  const restored = useRef(loadAutosave());
  const {project, update, undo, redo, replace, endGesture, canUndo, canRedo} = useProjectStore(() => restored.current?.project ?? buildDemo());
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [autoOpen, setAutoOpen] = useState(false);
  const [sideTab, setSideTab] = useState('inspector');
  const [importing, setImporting] = useState<string | null>(null);
  const [notice, setNotice] = useState<{status: 'info' | 'error' | 'success' | 'warning'; title: string; description?: string} | null>(null);
  const [missing, setMissing] = useState<MediaAsset[]>([]);
  const [serverOk, setServerOk] = useState(false);
  const [quality, setQuality] = useState(1);
  const [guides, setGuides] = useState(false);
  const pool = useMemo(() => new MediaPool(), []);
  const projectRef = useRef(project);
  projectRef.current = project;
  const openRef = useRef<HTMLInputElement>(null);
  const relinkRef = useRef<HTMLInputElement>(null);

  // --- Server connection -----------------------------------------------------
  useEffect(() => {
    const unsub = server.subscribe(() => setServerOk(server.connected));
    server.check();
    const iv = setInterval(() => server.check(), 8000);
    return () => {
      unsub();
      clearInterval(iv);
    };
  }, []);

  // --- Restore media for an autosaved project --------------------------------
  const relinkFromServer = useCallback(async (assets: MediaAsset[]) => {
    const still: MediaAsset[] = [];
    for (const a of assets) {
      const r = await rehydrateFromServer(a);
      if (r) update(p => ({...p, assets: p.assets.map(x => (x.id === a.id ? r : x))}));
      else still.push(a);
    }
    setMissing(still);
  }, [update]);

  useEffect(() => {
    const miss = restored.current?.missing ?? [];
    if (!miss.length) return;
    // Wait for the first server check so originals can be re-attached automatically.
    const t = setTimeout(() => relinkFromServer(miss), 600);
    return () => clearTimeout(t);
  }, [relinkFromServer]);

  // --- Autosave ---------------------------------------------------------------
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        localStorage.setItem(AUTOSAVE, serialise(project));
      } catch {
        /* storage full — ignore */
      }
    }, 800);
    return () => clearTimeout(t);
  }, [project]);

  // --- Playback ----------------------------------------------------------------
  const togglePlay = useCallback(() => {
    const dur = projectRef.current.comp.duration;
    const t = clock.time >= dur - 1e-3 ? 0 : clock.time;
    clock.set(t, !clock.playing);
  }, []);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (clock.playing) {
        const dur = projectRef.current.comp.duration;
        const t = clock.time + dt;
        if (t >= dur) clock.set(dur, false);
        else clock.set(t, true);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  // --- Layer operations --------------------------------------------------------
  const addPreset = useCallback(
    (presetId: string, x?: number, y?: number) => {
      const preset = getPreset(presetId);
      const p = projectRef.current;
      const layer = createLayer(presetId, p, {time: preset.kind === 'adjust' && preset.category === 'Transitions' ? Math.max(0, clock.time - preset.duration / 2) : clock.time, x, y});
      update(pr => {
        const layers = preset.fullFrame ? [...pr.layers, layer] : [layer, ...pr.layers];
        const comp = {...pr.comp, duration: Math.max(pr.comp.duration, layer.start + layer.duration)};
        return {...pr, layers, comp};
      });
      setSelectedId(layer.id);
    },
    [update],
  );

  const addAssetLayer = useCallback(
    (assetId: string, x?: number, y?: number, atTime?: number) => {
      // Look the asset up inside the updater: right after an import the ref
      // has not re-rendered yet, but the pending project state already has it.
      const time = atTime ?? clock.time;
      const newId = uid();
      update(pr => {
        const asset = pr.assets.find(a => a.id === assetId);
        if (!asset || asset.kind === 'audio') return pr;
        const type = asset.kind === 'video' ? 'media-video' : asset.kind === 'svg' ? 'media-svg' : 'media-image';
        const layer = {...createLayer(type, pr, {time, asset, x, y}), id: newId};
        // Videos go under the graphics; stills go on top.
        const layers = asset.kind === 'video' ? [...pr.layers, layer] : [layer, ...pr.layers];
        return {...pr, layers, comp: {...pr.comp, duration: Math.max(pr.comp.duration, layer.start + layer.duration)}};
      });
      setSelectedId(newId);
    },
    [update],
  );

  const importFiles = useCallback(
    async (files: File[]) => {
      for (const file of files) {
        if (/\.json$/i.test(file.name)) continue;
        setImporting(`Importing ${file.name}…`);
        try {
          const asset = await importFile(file, setImporting);
          const isFirstVideo = asset.kind === 'video' && !projectRef.current.assets.some(a => a.kind === 'video');
          update(p => {
            let next: Project = {...p, assets: [...p.assets, asset]};
            // The first video sets the comp to its native size, frame rate and length,
            // so exports keep the original quality. Demo layers are cleared.
            if (isFirstVideo) {
              const onlyDemo = p.name === 'Motion Studio demo';
              next = {
                ...next,
                name: onlyDemo ? asset.name.replace(/\.[^.]+$/, '') : p.name,
                layers: onlyDemo ? [] : p.layers,
                comp: {...p.comp, width: Math.round(asset.width), height: Math.round(asset.height), fps: asset.fps, duration: Math.max(asset.duration, onlyDemo ? 0 : contentEnd(p))},
              };
            }
            return next;
          });
          addAssetLayer(asset.id, undefined, undefined, isFirstVideo ? 0 : undefined);
          if (isFirstVideo) {
            clock.set(0, false);
            setNotice({
              status: 'success',
              title: `Comp set to ${Math.round(asset.width)}×${Math.round(asset.height)} @ ${asset.fps} fps to match “${asset.name}”`,
              description: asset.serverId ? 'The original is stored by the export server — overlay-mode exports keep your footage untouched.' : 'Start the export server (npm start) to keep the original for ProRes/DNxHR exports.',
            });
          }
        } catch (e) {
          setNotice({status: 'error', title: `Couldn’t import ${file.name}`, description: String((e as Error).message ?? e)});
        }
      }
      setImporting(null);
    },
    [update, addAssetLayer],
  );

  /** Import for Auto Edit: adds the asset without touching the timeline. */
  const importForAuto = useCallback(
    async (file: File) => {
      setImporting(`Importing ${file.name}…`);
      try {
        const asset = await importFile(file, setImporting);
        update(p => ({...p, assets: [...p.assets, asset]}));
        return asset;
      } catch (e) {
        setNotice({status: 'error', title: `Couldn’t import ${file.name}`, description: String((e as Error).message ?? e)});
        return null;
      } finally {
        setImporting(null);
      }
    },
    [update],
  );

  const deleteLayer = useCallback(
    (id: string) => {
      update(p => ({...p, layers: p.layers.filter(l => l.id !== id)}));
      setSelectedId(null);
    },
    [update],
  );

  const duplicateLayer = useCallback(
    (id: string) => {
      const src = projectRef.current.layers.find(l => l.id === id);
      if (!src) return;
      const copy = {...structuredClone(src), id: uid(), name: `${src.name} copy`};
      update(p => {
        const i = p.layers.findIndex(l => l.id === id);
        const layers = [...p.layers];
        layers.splice(i, 0, copy);
        return {...p, layers};
      });
      setSelectedId(copy.id);
    },
    [update],
  );

  // --- Save / open ---------------------------------------------------------------
  const saveProject = useCallback(() => {
    const blob = new Blob([serialise(projectRef.current)], {type: 'application/json'});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${projectRef.current.name.replace(/[^\w\- ]+/g, '').trim() || 'project'}.motion.json`;
    a.click();
    setNotice({status: 'success', title: 'Project saved', description: 'Media files are referenced by name (and kept by the export server when it’s running).'});
  }, []);

  const openProject = useCallback(
    async (file: File) => {
      try {
        const p = JSON.parse(await file.text()) as Project;
        if (p.version !== 1 || !Array.isArray(p.layers)) throw new Error('Not a Motion Studio project');
        replace(p);
        setSelectedId(null);
        clock.set(0, false);
        await relinkFromServer(p.assets);
      } catch (e) {
        setNotice({status: 'error', title: 'Couldn’t open project', description: String((e as Error).message ?? e)});
      }
    },
    [replace, relinkFromServer],
  );

  const relink = useCallback(
    async (files: File[]) => {
      const left: MediaAsset[] = [];
      for (const a of missing) {
        const f = files.find(x => x.name === a.name);
        if (!f) {
          left.push(a);
          continue;
        }
        let r = await rehydrateAsset(a, f);
        if (server.connected && a.kind === 'video') {
          try {
            const fresh = await importFile(f);
            r = {...fresh, id: a.id};
          } catch {
            /* keep local */
          }
        }
        update(p => ({...p, assets: p.assets.map(x => (x.id === a.id ? r : x))}));
      }
      setMissing(left);
    },
    [missing, update],
  );

  // --- Keyboard shortcuts ----------------------------------------------------------
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.closest('input, textarea, select, [contenteditable="true"], [role="listbox"], [role="combobox"]')) return;
      const mod = e.metaKey || e.ctrlKey;
      const p = projectRef.current;
      const fps = p.comp.fps;
      if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if (mod && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        e.shiftKey ? redo() : undo();
      } else if (mod && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
      } else if (mod && e.key.toLowerCase() === 's') {
        e.preventDefault();
        saveProject();
      } else if (mod && e.key.toLowerCase() === 'd' && selectedId) {
        e.preventDefault();
        duplicateLayer(selectedId);
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) {
        e.preventDefault();
        deleteLayer(selectedId);
      } else if (e.key === ',' || e.key === '<') clock.set(Math.max(0, Math.round((clock.time - 1 / fps) * fps) / fps), false);
      else if (e.key === '.' || e.key === '>') clock.set(Math.min(p.comp.duration, Math.round((clock.time + 1 / fps) * fps) / fps), false);
      else if (e.key === 'Home') clock.set(0, false);
      else if (e.key === 'End') clock.set(p.comp.duration, false);
      else if (e.key === 'Escape') setSelectedId(null);
      else if (selectedId && e.key.startsWith('Arrow')) {
        e.preventDefault();
        const d = e.shiftKey ? 10 : 1;
        const dx = e.key === 'ArrowLeft' ? -d : e.key === 'ArrowRight' ? d : 0;
        const dy = e.key === 'ArrowUp' ? -d : e.key === 'ArrowDown' ? d : 0;
        update(
          pr =>
            mapLayer(pr, selectedId, l => {
              const lt = clock.time - l.start;
              const x = l.keyframes.x?.length ? null : l.transform.x;
              const y = l.keyframes.y?.length ? null : l.transform.y;
              let out = l;
              out = setPropAt(out, 'x', (x ?? l.transform.x) + dx, lt);
              out = setPropAt(out, 'y', (y ?? l.transform.y) + dy, lt);
              return out;
            }),
          {coalesce: `nudge-${selectedId}`},
        );
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedId, togglePlay, undo, redo, saveProject, duplicateLayer, deleteLayer, update]);

  const selected = project.layers.find(l => l.id === selectedId) ?? null;

  const header = (
    <LayoutHeader hasDivider padding={0}>
      <Toolbar
        label="Main toolbar"
        size="md"
        startContent={
          <>
            <Icon icon={Clapperboard} color="accent" />
            <Heading level={1}>
              Motion Studio
            </Heading>
            <Badge label={project.name} variant="neutral" />
            <IconButton label="Undo (⌘Z)" tooltip="Undo · ⌘Z" size="sm" variant="ghost" isDisabled={!canUndo} icon={<Icon icon={Undo2} />} onClick={undo} />
            <IconButton label="Redo (⇧⌘Z)" tooltip="Redo · ⇧⌘Z" size="sm" variant="ghost" isDisabled={!canRedo} icon={<Icon icon={Redo2} />} onClick={redo} />
          </>
        }
        endContent={
          <>
            <Selector
              label="Preview quality"
              isLabelHidden
              size="sm"
              width={150}
              value={String(quality)}
              onChange={v => setQuality(Number(v))}
              options={[
                {value: '1', label: 'Preview: Full'},
                {value: '0.5', label: 'Preview: Half'},
                {value: '0.25', label: 'Preview: Quarter'},
              ]}
            />
            <ToggleButton label="Safe-area guides" tooltip="Title/action safe guides" size="sm" icon={<Icon icon={Grid3x3} />} isIconOnly isPressed={guides} onPressedChange={setGuides} />
            <Button label="Demo" size="sm" variant="ghost" icon={<Icon icon={Sparkles} />} tooltip="Load the demo composition" onClick={() => {
              replace(buildDemo());
              setSelectedId(null);
              clock.set(0, false);
            }} />
            <IconButton label="Open project" tooltip="Open project (.motion.json)" size="sm" variant="ghost" icon={<Icon icon={FolderOpen} />} onClick={() => openRef.current?.click()} />
            <IconButton label="Save project (⌘S)" tooltip="Save project · ⌘S" size="sm" variant="ghost" icon={<Icon icon={Save} />} onClick={saveProject} />
            <Badge label={serverOk ? `ffmpeg ready${server.health?.ffmpeg.ok ? '' : ' (missing!)'}` : 'Browser-only mode'} variant={serverOk && server.health?.ffmpeg.ok ? 'success' : 'warning'} />
            <Button label="Auto Edit" size="sm" variant="secondary" icon={<Icon icon={Wand2} />} tooltip="Edit your video automatically in a creator style" onClick={() => setAutoOpen(true)} />
            <Button label="Export" size="sm" variant="primary" icon={<Icon icon={Download} />} onClick={() => setExportOpen(true)} isDisabled={!project.layers.length} />
          </>
        }
      />
      <input ref={openRef} type="file" accept=".json,application/json" hidden onChange={e => {
        const f = e.target.files?.[0];
        if (f) openProject(f);
        e.target.value = '';
      }} />
      <input ref={relinkRef} type="file" multiple hidden onChange={e => {
        if (e.target.files?.length) relink([...e.target.files]);
        e.target.value = '';
      }} />
    </LayoutHeader>
  );

  return (
    <>
      <Layout
        height="fill"
        style={{height: "100dvh"}}
        header={header}
        start={
          <LayoutPanel width={310} hasDivider padding={0} label="Library">
            <Library assets={project.assets} onAdd={id => addPreset(id)} onAddAsset={id => addAssetLayer(id)} onImport={importFiles} importing={importing} />
          </LayoutPanel>
        }
        end={
          <LayoutPanel width={330} hasDivider padding={0} label="Inspector">
            <VStack gap={0} height="100%" style={{minHeight: 0}}>
              <TabList value={sideTab} onChange={setSideTab} layout="fill" hasDivider size="sm">
                <Tab value="inspector" label="Inspector" icon={<Icon icon={SlidersHorizontal} />} />
                <Tab value="report" label="Edit report" icon={<Icon icon={ListChecks} />} />
              </TabList>
              <StackItem size="fill" style={{minHeight: 0}}>
                {sideTab === 'inspector' ? <Inspector project={project} layer={selected} update={update} onDelete={deleteLayer} onDuplicate={duplicateLayer} /> : <EditReport project={project} />}
              </StackItem>
            </VStack>
          </LayoutPanel>
        }
        content={
          <LayoutContent padding={0}>
            <VStack gap={0} height="100%" style={{minHeight: 0}}>
              {(notice || missing.length > 0) && (
                <VStack gap={1} padding={2}>
                  {missing.length > 0 && (
                    <Banner
                      status="warning"
                      title={`${missing.length} media file${missing.length > 1 ? 's' : ''} need relinking`}
                      description={missing.map(m => m.name).join(', ')}
                      endContent={<Button label="Relink…" size="sm" icon={<Icon icon={Upload} />} onClick={() => relinkRef.current?.click()} />}
                      isDismissable
                      onDismiss={() => setMissing([])}
                    />
                  )}
                  {notice && <Banner status={notice.status} title={notice.title} description={notice.description} isDismissable onDismiss={() => setNotice(null)} />}
                </VStack>
              )}
              <Stage
                project={project}
                selectedId={selectedId}
                onSelect={setSelectedId}
                update={update}
                endGesture={endGesture}
                pool={pool}
                quality={quality}
                showGuides={guides}
                onDropPreset={(id, x, y) => addPreset(id, x, y)}
                onDropAsset={(id, x, y) => addAssetLayer(id, x, y)}
                onDropFiles={importFiles}
              />
              <StackItem style={{height: 'calc(var(--spacing-12) * 5.5)', flexShrink: 0, borderTop: '1px solid var(--color-border)'}}>
                <Timeline project={project} selectedId={selectedId} onSelect={setSelectedId} update={update} endGesture={endGesture} togglePlay={togglePlay} />
              </StackItem>
            </VStack>
          </LayoutContent>
        }
      />
      {autoOpen && (
        <AutoEditDialog
          isOpen={autoOpen}
          onClose={() => setAutoOpen(false)}
          assets={project.assets}
          onImportVideo={importForAuto}
          onApply={p => {
            update(() => p);
            setSelectedId(null);
            setSideTab('report');
            clock.set(0, false);
            setNotice({status: 'success', title: `Auto edit done: ${p.auto?.cuts ?? 0} cuts, ${p.layers.length - 1} graphics layers`, description: 'Every decision is listed in the Edit report tab. Everything is editable; Undo restores your previous project.'});
          }}
        />
      )}
      {exportOpen && <ExportDialog isOpen={exportOpen} onClose={() => setExportOpen(false)} project={project} serverOk={serverOk && Boolean(server.health?.ffmpeg.ok)} />}
    </>
  );
}

export {newProject};
