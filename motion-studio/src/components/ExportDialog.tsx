import {useEffect, useMemo, useRef, useState} from 'react';
import {Download, Server, MonitorDown} from 'lucide-react';
import {Banner} from '@astryxdesign/core/Banner';
import {Button} from '@astryxdesign/core/Button';
import {Dialog, DialogHeader} from '@astryxdesign/core/Dialog';
import {Icon} from '@astryxdesign/core/Icon';
import {HStack, StackItem, VStack} from '@astryxdesign/core/Layout';
import {NumberInput} from '@astryxdesign/core/NumberInput';
import {ProgressBar} from '@astryxdesign/core/ProgressBar';
import {SegmentedControl, SegmentedControlItem} from '@astryxdesign/core/SegmentedControl';
import {Selector} from '@astryxdesign/core/Selector';
import {Switch} from '@astryxdesign/core/Switch';
import {Text} from '@astryxdesign/core/Text';
import {clock} from '../engine/clock';
import type {Project} from '../engine/types';
import {EXPORT_FORMATS, overlayCandidate, recommendedBitrate, runExport, type ExportFormat, type ExportProgress, type ExportResult} from '../export/exporter';
import {server} from '../export/server';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  project: Project;
  serverOk: boolean;
}

const even = (n: number) => Math.max(2, Math.round(n / 2) * 2);

function sizeFor(key: string, cw: number, ch: number): [number, number] {
  if (key === 'comp') return [even(cw), even(ch)];
  const long = key === 'uhd' ? 3840 : key === '1440' ? 2560 : key === '1080' ? 1920 : key === 'dci' ? 4096 : 1280;
  const landscape = cw >= ch;
  // Long edge = target; keeps the comp's aspect ratio (16:9 → 3840×2160, 9:16 → 2160×3840).
  if (key === 'dci') return landscape ? [4096, even((4096 * ch) / cw)] : [even((4096 * cw) / ch), 4096];
  const short = Math.round((long * 9) / 16);
  if (Math.abs(cw / ch - 16 / 9) < 0.01) return [long, short];
  if (Math.abs(ch / cw - 16 / 9) < 0.01) return [short, long];
  return landscape ? [long, even((long * ch) / cw)] : [even((long * cw) / ch), long];
}

export function ExportDialog({isOpen, onClose, project, serverOk}: Props) {
  const {comp} = project;
  const [format, setFormat] = useState<ExportFormat>(serverOk ? 'prores422hq' : 'h264');
  const [sizeKey, setSizeKey] = useState('comp');
  const [range, setRange] = useState<'all' | 'from'>('all');
  const [engine, setEngine] = useState<'server' | 'browser'>(serverOk ? 'server' : 'browser');
  const [alpha, setAlpha] = useState(true);
  const [progress, setProgress] = useState<ExportProgress | null>(null);
  const [result, setResult] = useState<ExportResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const info = EXPORT_FORMATS.find(f => f.id === format)!;
  const [w, h] = sizeFor(sizeKey, comp.width, comp.height);
  const recommended = recommendedBitrate(w, h, comp.fps, format);
  const [bitrate, setBitrate] = useState(recommended);
  useEffect(() => setBitrate(recommended), [recommended]);
  useEffect(() => {
    if (!serverOk) {
      setEngine('browser');
      if (info.needsServer) setFormat('h264');
    }
  }, [serverOk, info.needsServer]);
  useEffect(() => {
    if (info.needsServer && serverOk) setEngine('server');
  }, [info.needsServer, serverOk]);

  const start = range === 'from' ? Math.min(clock.time, comp.duration - 1 / comp.fps) : 0;
  const ov = useMemo(() => overlayCandidate(project), [project]);
  const running = Boolean(progress) && !result && !error;
  const canAlpha = format === 'prores4444xq' && comp.transparent;

  const go = async () => {
    setError(null);
    setResult(null);
    const ac = new AbortController();
    abortRef.current = ac;
    clock.set(clock.time, false);
    setProgress({frame: 0, total: 1, phase: 'Starting…', fps: 0});
    try {
      const r = await runExport(
        project,
        {format, width: w, height: h, fps: comp.fps, start, end: comp.duration, bitrate, name: project.name, engine: info.needsServer ? 'server' : engine, alpha: canAlpha && alpha},
        setProgress,
        ac.signal,
      );
      setResult(r);
    } catch (e) {
      setError(e instanceof DOMException && e.name === 'AbortError' ? 'Export cancelled.' : String((e as Error).message ?? e));
    }
  };

  const eta = progress && progress.fps > 0 ? (progress.total - progress.frame) / progress.fps : 0;

  return (
    <Dialog isOpen={isOpen} onOpenChange={o => !o && !running && onClose()} width={620} purpose="form">
      <DialogHeader title="Export" subtitle={`${project.name} · ${(comp.duration - start).toFixed(2)}s · ${comp.fps} fps`} onOpenChange={o => !o && !running && onClose()} hasDivider />
      <VStack gap={3} padding={4}>
        <Selector
          label="Format"
          value={format}
          onChange={v => setFormat(v as ExportFormat)}
          options={[
            {type: 'section', title: 'Archiving, mastering & further editing', options: EXPORT_FORMATS.filter(f => f.needsServer).map(f => ({value: f.id, label: f.label, description: f.use, disabled: !serverOk}))},
            {type: 'section', title: 'Social media & YouTube', options: EXPORT_FORMATS.filter(f => !f.needsServer).map(f => ({value: f.id, label: f.label, description: f.use}))},
          ]}
          isDisabled={running}
        />
        {!serverOk && (
          <Banner
            status="info"
            title="ProRes and DNxHR need the local export server"
            description="Run `npm start` in the motion-studio folder (requires ffmpeg). MP4 exports still work right here in the browser."
          />
        )}
        <HStack gap={2}>
          <StackItem size="fill">
            <Selector
              label="Resolution"
              value={sizeKey}
              onChange={setSizeKey}
              isDisabled={running}
              options={[
                {value: 'comp', label: `Match comp / source (${even(comp.width)}×${even(comp.height)})`},
                {value: 'uhd', label: `4K UHD (${sizeFor('uhd', comp.width, comp.height).join('×')})`},
                {value: 'dci', label: `DCI 4K (${sizeFor('dci', comp.width, comp.height).join('×')})`},
                {value: '1440', label: `1440p (${sizeFor('1440', comp.width, comp.height).join('×')})`},
                {value: '1080', label: `1080p (${sizeFor('1080', comp.width, comp.height).join('×')})`},
              ]}
            />
          </StackItem>
          {info.bitrate && <NumberInput label="Bitrate" units="Mbps" width={130} value={bitrate} min={1} max={400} onChange={setBitrate} isDisabled={running} />}
        </HStack>
        {info.bitrate && (
          <Text type="supporting" size="xsm" color="secondary">
            Recommended for {w}×{h} @ {comp.fps} fps: {recommended} Mbps (YouTube’s upload guidance plus headroom for sharp graphics). Vector graphics are re-rendered at the export size, so 4K upscales stay crisp.
          </Text>
        )}
        <SegmentedControl label="Range" value={range} onChange={v => setRange(v as 'all' | 'from')} size="sm" isDisabled={running}>
          <SegmentedControlItem value="all" label="Whole composition" />
          <SegmentedControlItem value="from" label={`From playhead (${clock.time.toFixed(2)}s)`} />
        </SegmentedControl>
        {!info.needsServer && serverOk && (
          <SegmentedControl label="Encoder" value={engine} onChange={v => setEngine(v as 'server' | 'browser')} size="sm" isDisabled={running}>
            <SegmentedControlItem value="server" label="ffmpeg (best)" icon={<Icon icon={Server} />} />
            <SegmentedControlItem value="browser" label="In browser" icon={<Icon icon={MonitorDown} />} />
          </SegmentedControl>
        )}
        {format === 'prores4444xq' && (
          <Switch label="Keep transparency (alpha channel)" value={canAlpha && alpha} isDisabled={!comp.transparent || running} onChange={setAlpha} description={comp.transparent ? 'Background stays transparent in the .mov.' : 'Turn on “Transparent background” in Composition settings to export alpha.'} />
        )}
        {(engine === 'server' || info.needsServer) && serverOk && (
          <Banner
            status={ov.ok ? 'success' : 'info'}
            title={ov.ok ? 'Overlay mode — original pixels untouched' : 'Composite mode'}
            description={ov.ok ? `${ov.reason} Your footage is decoded by ffmpeg at its full bit depth; only the motion graphics come from the browser.` : `${ov.reason} Every frame is rendered by Motion Studio and encoded by ffmpeg.`}
          />
        )}
        {progress && (
          <VStack gap={1}>
            <ProgressBar label={progress.phase} value={progress.frame} max={progress.total} hasValueLabel formatValueLabel={(v, m) => `${v} / ${m} frames`} />
            <Text type="supporting" size="xsm" color="secondary" hasTabularNumbers>
              {progress.fps > 0 ? `${progress.fps.toFixed(1)} fps · about ${Math.ceil(eta)}s left` : progress.phase}
            </Text>
          </VStack>
        )}
        {error && <Banner status="error" title="Export failed" description={error} />}
        {result && (
          <Banner
            status="success"
            title={`Exported ${result.file}`}
            description={`${(result.size / 1e6).toFixed(1)} MB${result.path ? ` · saved to ${result.path}` : ''}`}
            endContent={
              <Button
                label="Download"
                icon={<Icon icon={Download} />}
                variant="primary"
                size="sm"
                onClick={() => {
                  const a = document.createElement('a');
                  a.href = result.url;
                  a.download = result.file;
                  a.click();
                }}
              />
            }
          />
        )}
        <HStack gap={2} justify="end">
          {running ? (
            <Button label="Cancel export" variant="destructive" onClick={() => abortRef.current?.abort()} />
          ) : (
            <Button label="Close" variant="secondary" onClick={onClose} />
          )}
          <Button label={result ? 'Export again' : `Export ${info.ext.toUpperCase()}`} variant="primary" icon={<Icon icon={Download} />} onClick={go} isDisabled={running || (info.needsServer && !server.connected)} isLoading={running} />
        </HStack>
      </VStack>
    </Dialog>
  );
}
