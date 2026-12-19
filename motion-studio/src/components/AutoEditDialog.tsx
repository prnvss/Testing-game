import {useEffect, useMemo, useRef, useState} from 'react';
import {Download, Wand2} from 'lucide-react';
import {Banner} from '@astryxdesign/core/Banner';
import {Button} from '@astryxdesign/core/Button';
import {Dialog, DialogHeader} from '@astryxdesign/core/Dialog';
import {FileInput} from '@astryxdesign/core/FileInput';
import {Heading} from '@astryxdesign/core/Heading';
import {Icon} from '@astryxdesign/core/Icon';
import {HStack, StackItem, VStack} from '@astryxdesign/core/Layout';
import {ProgressBar} from '@astryxdesign/core/ProgressBar';
import {SelectableCard} from '@astryxdesign/core/SelectableCard';
import {Selector} from '@astryxdesign/core/Selector';
import {Slider} from '@astryxdesign/core/Slider';
import {Switch} from '@astryxdesign/core/Switch';
import {Text} from '@astryxdesign/core/Text';
import {TextInput} from '@astryxdesign/core/TextInput';
import {autoEdit} from '../auto/director';
import {STYLES, type EditStyle} from '../auto/styles';
import {parseSubtitles} from '../auto/transcript';
import {originals} from '../engine/media';
import {uid} from '../engine/random';
import type {MediaAsset, Project} from '../engine/types';
import {server} from '../export/server';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  assets: MediaAsset[];
  /** Imports a video file and resolves to its asset. */
  onImportVideo: (file: File) => Promise<MediaAsset | null>;
  onApply: (project: Project) => void;
}

/**
 * Auto Edit: pick footage and a style; the server analyses the footage and the
 * director builds an editable project (cuts, reframes, graphics, look, sound).
 */
export function AutoEditDialog({isOpen, onClose, assets, onImportVideo, onApply}: Props) {
  const videos = assets.filter(a => a.kind === 'video');
  const [sourceId, setSourceId] = useState<string>(videos[0]?.id ?? '');
  const [styleId, setStyleId] = useState<EditStyle['id']>('herman');
  const [title, setTitle] = useState('');
  const [opts, setOpts] = useState({cutPauses: true, removeFillers: true, removeRetakes: true, reframe: true, graphics: true, captions: true, subtitles: false, look: true, sfx: true});
  const [subs, setSubs] = useState<File | null>(null);
  const [music, setMusic] = useState<File | null>(null);
  const [musicVol, setMusicVol] = useState(0.35);
  const [status, setStatus] = useState<{phase: string; progress: number} | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dl, setDl] = useState<{got: number; total: number} | null>(null);
  const [lang, setLang] = useState<'base.en' | 'base'>('base.en');
  const [, force] = useState(0);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => server.subscribe(() => force(n => n + 1)), []);
  useEffect(() => {
    if (!sourceId && videos[0]) setSourceId(videos[0].id);
  }, [videos, sourceId]);

  const source = videos.find(a => a.id === sourceId);
  const style = STYLES.find(s => s.id === styleId)!;
  const whisper = server.health?.whisper;
  const running = Boolean(status);
  const transcriptNote = useMemo(() => {
    if (subs) return {status: 'success' as const, text: `Using subtitles from ${subs.name}.`};
    if (whisper?.ready) return {status: 'success' as const, text: 'Speech is transcribed on this computer with whisper.cpp (nothing is uploaded anywhere).'};
    if (whisper?.bin) return {status: 'warning' as const, text: 'whisper.cpp is installed but needs a speech model (one-time download, 148 MB).'};
    return {status: 'warning' as const, text: 'No transcript: cuts, reframes, look and sound still work, but lists, numbers, chapters and captions need words. Add an .srt/.vtt, or install whisper.cpp (Mac: brew install whisper-cpp) and restart Motion Studio.'};
  }, [subs, whisper]);

  const set = (k: keyof typeof opts) => (v: boolean) => setOpts(o => ({...o, [k]: v}));

  const run = async () => {
    if (!source) return;
    setError(null);
    const ac = new AbortController();
    abortRef.current = ac;
    try {
      if (!source.serverId) throw new Error('This clip is not on the Motion Studio server. Re-import it while the server is running (open Motion Studio from its launcher).');
      setStatus({phase: 'Analysing footage…', progress: 0});
      const an = await server.analyze(source.serverId, {transcribe: !subs}, s => setStatus({phase: s.phase === 'cached' ? 'Using earlier analysis' : s.phase, progress: s.progress}), ac.signal);
      if (subs) {
        an.words = parseSubtitles(await subs.text());
        an.transcript = 'subtitles';
      }
      setStatus({phase: 'Editing…', progress: 1});
      let musicRef: {assetId: string; volume: number} | undefined;
      const extra: MediaAsset[] = [];
      if (music) {
        const id = uid();
        originals.set(id, music);
        extra.push({id, kind: 'audio', name: music.name, url: URL.createObjectURL(music), width: 0, height: 0, duration: 0, fps: 0, hasAudio: true});
        musicRef = {assetId: id, volume: musicVol};
      }
      const project = autoEdit(source, an, {style, title, ...opts, music: musicRef});
      // Keep the other imported media available in the library.
      project.assets = [...project.assets, ...assets.filter(a => a.id !== source.id), ...extra];
      onApply(project);
      setStatus(null);
      onClose();
    } catch (e) {
      setStatus(null);
      if ((e as Error).name !== 'AbortError') setError(String((e as Error).message ?? e));
    }
  };

  const getModel = async () => {
    setError(null);
    try {
      setDl({got: 0, total: 1});
      await server.downloadModel(lang, (got, total) => setDl({got, total}));
    } catch (e) {
      setError(`Model download failed: ${(e as Error).message}`);
    } finally {
      setDl(null);
    }
  };

  return (
    <Dialog isOpen={isOpen} onOpenChange={o => !o && !running && onClose()} width={760} purpose="form">
      <DialogHeader title="Auto Edit" subtitle="Cuts, reframes, motion graphics, colour and sound — a normal project you can change afterwards." onOpenChange={o => !o && !running && onClose()} hasDivider />
      <VStack gap={4} padding={4}>
        {!server.connected && <Banner status="warning" title="The Motion Studio server isn’t running" description="Auto Edit analyses your footage with ffmpeg on this computer. Open Motion Studio from its launcher (or run npm start), then import your video." />}
        <HStack gap={2} align="end">
          <StackItem size="fill">
            <Selector label="Footage (A-roll)" value={sourceId} onChange={setSourceId} isDisabled={running || !videos.length} placeholder="Import a video first" options={videos.map(v => ({value: v.id, label: `${v.name} · ${v.width}×${v.height} · ${v.duration.toFixed(1)}s`}))} />
          </StackItem>
          <FileInput
            label="Import video"
            isLabelHidden
            value={null}
            accept="video/*,.mov,.mxf,.mkv"
            placeholder="Import video…"
            isDisabled={running}
            onChange={async f => {
              const file = Array.isArray(f) ? f[0] : f;
              if (!file) return;
              const a = await onImportVideo(file);
              if (a) setSourceId(a.id);
            }}
          />
        </HStack>

        <VStack gap={2}>
          <Heading level={4}>Style</Heading>
          <HStack gap={3}>
            {STYLES.map(s => (
              <StackItem key={s.id} size="fill">
                <SelectableCard label={s.name} isSelected={styleId === s.id} onChange={() => setStyleId(s.id)} isDisabled={running} padding={3} height="100%">
                  <VStack gap={1}>
                    <Text weight="semibold">{s.name}</Text>
                    <Text size="xsm" color="secondary">Inspired by {s.inspiredBy}</Text>
                    <Text size="sm" color="secondary">{s.summary}</Text>
                  </VStack>
                </SelectableCard>
              </StackItem>
            ))}
          </HStack>
        </VStack>

        <HStack gap={3}>
          <StackItem size="fill">
            <TextInput label="Video title" description="Shown as the title card after your hook line. Leave empty for none." value={title} onChange={setTitle} isDisabled={running} placeholder="e.g. How I edit every video" />
          </StackItem>
          <StackItem size="fill">
            <FileInput label="Subtitles (optional)" description=".srt or .vtt — used instead of automatic transcription." value={subs} accept=".srt,.vtt" isDisabled={running} onChange={f => setSubs((Array.isArray(f) ? f[0] : f) ?? null)} />
          </StackItem>
        </HStack>
        {whisper?.bin && !whisper.model && !subs && (
          <Selector label="Speech model" size="sm" value={lang} onChange={v => setLang(v as 'base.en' | 'base')} isDisabled={running || Boolean(dl)} options={[
            {value: 'base.en', label: 'English — fastest, most accurate for English (148 MB)'},
            {value: 'base', label: 'Any language — detects the language automatically (148 MB)'},
          ]} />
        )}
        <Banner
          status={transcriptNote.status}
          title="Transcript"
          description={transcriptNote.text}
          endContent={whisper?.bin && !whisper.model && !subs ? <Button label={dl ? `${Math.round((dl.got / Math.max(1, dl.total)) * 100)}%` : 'Download model'} size="sm" icon={<Icon icon={Download} />} onClick={getModel} isLoading={Boolean(dl)} isDisabled={running} /> : undefined}
        />

        <HStack gap={6} align="start">
          <StackItem size="fill">
            <VStack gap={2}>
              <Heading level={4}>Edit</Heading>
              <Switch label="Cut pauses" description={`Remove silences over ${style.gapCut} s`} value={opts.cutPauses} onChange={set('cutPauses')} isDisabled={running} />
              <Switch label="Remove “um” / “uh”" value={opts.removeFillers} onChange={set('removeFillers')} isDisabled={running} />
              <Switch label="Remove retakes" description="Drop a sentence you restarted" value={opts.removeRetakes} onChange={set('removeRetakes')} isDisabled={running} />
              <Switch label="Punch-ins and reframes" value={opts.reframe} onChange={set('reframe')} isDisabled={running} />
            </VStack>
          </StackItem>
          <StackItem size="fill">
            <VStack gap={2}>
              <Heading level={4}>Graphics & finish</Heading>
              <Switch label="Motion graphics" description="Title, lists, numbers, chapters, calls to action" value={opts.graphics} onChange={set('graphics')} isDisabled={running} />
              <Switch label={style.graphics === 'hud' ? 'Statement cards' : 'Key-line captions'} value={opts.captions} onChange={set('captions')} isDisabled={running || !opts.graphics} />
              <Switch label="Subtitles" value={opts.subtitles} onChange={set('subtitles')} isDisabled={running} />
              <Switch label="Colour look" description={style.look.name} value={opts.look} onChange={set('look')} isDisabled={running} />
              <Switch label="Sound effects" value={opts.sfx} onChange={set('sfx')} isDisabled={running} />
            </VStack>
          </StackItem>
        </HStack>

        <HStack gap={3} align="end">
          <StackItem size="fill">
            <FileInput label="Background music (optional)" description="Looped, faded and ducked under your voice; mix normalised to −16 LUFS." value={music} accept="audio/*,.mp3,.wav,.m4a,.aac" isDisabled={running} onChange={f => setMusic((Array.isArray(f) ? f[0] : f) ?? null)} />
          </StackItem>
          {music && (
            <StackItem size="fill">
              <Slider label="Music level" value={musicVol} min={0.05} max={1} step={0.05} onChange={(v: number) => setMusicVol(v)} isDisabled={running} />
            </StackItem>
          )}
        </HStack>

        {status && <ProgressBar label={status.phase} value={Math.round(status.progress * 100)} max={100} hasValueLabel />}
        {error && <Banner status="error" title="Auto Edit failed" description={error} />}
        <HStack gap={2} justify="end">
          {running ? <Button label="Cancel" variant="secondary" onClick={() => abortRef.current?.abort()} /> : <Button label="Close" variant="secondary" onClick={onClose} />}
          <Button label="Edit my video" variant="primary" icon={<Icon icon={Wand2} />} onClick={run} isLoading={running} isDisabled={running || !source || !server.connected} />
        </HStack>
        <Text type="supporting" size="xsm" color="secondary">This replaces the current project (undo brings it back).</Text>
      </VStack>
    </Dialog>
  );
}
