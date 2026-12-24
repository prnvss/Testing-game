import {useCallback, useEffect, useRef, useState} from 'react';
import {LayoutTemplate, Monitor, MousePointerClick, Pencil, Redo2, SlidersHorizontal, Smartphone, Tablet, Undo2, X} from 'lucide-react';
import {Button} from '@astryxdesign/core/Button';
import {Dialog} from '@astryxdesign/core/Dialog';
import {Divider} from '@astryxdesign/core/Divider';
import {useMediaQuery} from '@astryxdesign/core/hooks';
import {Icon} from '@astryxdesign/core/Icon';
import {Layout, LayoutContent, LayoutFooter, LayoutHeader, LayoutPanel} from '@astryxdesign/core/Layout';
import {Section} from '@astryxdesign/core/Section';
import {SegmentedControl, SegmentedControlItem} from '@astryxdesign/core/SegmentedControl';
import {HStack, VStack} from '@astryxdesign/core/Stack';
import {Tab, TabList} from '@astryxdesign/core/TabList';
import {Heading, Text} from '@astryxdesign/core/Text';
import {useToast} from '@astryxdesign/core/Toast';
import {Toolbar} from '@astryxdesign/core/Toolbar';
import {api, wp, type Saved} from '../api';
import type {Design, Item} from '../model';
import {addBlock, moveBlock, newId} from './blocks';
import {Canvas} from './Canvas';
import {storeDraft} from './drafts';
import {Credits} from './Gallery';
import {LookPanel} from './LookPanel';
import {ProductPanel} from './ProductPanel';
import {SectionPanel} from './SectionPanel';
import {SeoPanel} from './SeoPanel';
import {ShipDialog} from './ShipDialog';
import {useDesign} from './useDesign';

const WIDTHS = {desktop: '100%', tablet: '820px', phone: '390px'};
type Viewport = keyof typeof WIDTHS;

/** Writes an inline text edit such as `items.2.title` back into a section. */
function editText(d: Design, id: string, path: string, text: string): Design {
  const [key, i, field] = path.split('.');
  return {
    ...d,
    sections: d.sections.map(s => {
      if (s.id !== id) return s;
      if (field === undefined) return {...s, props: {...s.props, [key]: text}};
      const rows = (Array.isArray(s.props[key]) ? s.props[key] : []) as Item[];
      return {...s, props: {...s.props, [key]: rows.map((r, n) => (n === Number(i) ? {...r, [field]: text} : r))}};
    }),
  };
}

export function Editor({initial, saved: savedAtStart, onExit}: {initial: Design; saved: Saved | null; onExit?: () => void}) {
  const toast = useToast();
  const isMobile = useMediaQuery('(max-width: 860px)');
  const {design, update, undo, redo, canUndo, canRedo} = useDesign(initial);
  const [tab, setTab] = useState('sections');
  const [section, setSection] = useState('');
  const [product, setProduct] = useState('');
  const [viewport, setViewport] = useState<Viewport>('desktop');
  const [trying, setTrying] = useState(false);
  const [shipping, setShipping] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const [status, setStatus] = useState('');
  const saved = useRef(savedAtStart);
  const latest = useRef(design);
  useEffect(() => {latest.current = design;}, [design]);
  const isTheme = wp?.mode === 'theme';
  const warned = useRef(false);

  useEffect(() => {
    if (isTheme) return;
    const t = window.setTimeout(() => {
      const ok = storeDraft({design, saved: saved.current});
      setStatus(ok ? 'Saved in this browser' : 'Too large to autosave');
      if (!ok && !warned.current) {
        warned.current = true;
        toast({type: 'error', body: 'This browser is out of space for autosave. Use smaller or fewer uploaded photos.'});
      }
    }, 500);
    return () => window.clearTimeout(t);
  }, [design, isTheme, toast]);

  const save = useCallback(async () => {
    saved.current = await api.save(latest.current, saved.current);
    storeDraft({design: latest.current, saved: saved.current});
    setStatus('Saved');
    return saved.current;
  }, []);
  const saveTheme = async () => {
    try {
      await api.saveTheme(latest.current);
      toast({body: 'Your store is updated.'});
    } catch (e) {
      toast({type: 'error', body: e instanceof Error ? e.message : 'That did not save.'});
    }
  };

  const pickSection = useCallback((id: string) => {
    setSection(id);
    setTab('sections');
  }, []);
  const onEdit = useCallback((id: string, path: string, text: string) => {
    update(d => editText(d, id, path, text));
  }, [update]);
  const addSection = useCallback((type: string, variant: string, before?: string) => {
    const id = newId();
    update(d => addBlock(d, type, variant, id, before));
    setSection(id);
    setTab('sections');
  }, [update]);
  const onDropBlock = useCallback((what: string, before: string) => {
    const [kind, value] = what.split(/:(.*)/s);
    if (kind === 'move') update(d => moveBlock(d, value, before));
    else addSection(...(value.split('/') as [string, string]), before);
  }, [update, addSection]);
  const openProduct = useCallback((id: string) => {
    setProduct(id);
    setTab('products');
    setPanelOpen(true);
  }, []);

  const history = (
    <>
      <Button label="Undo" variant="ghost" isIconOnly tooltip="Undo" icon={<Icon icon={Undo2} size="sm" />} isDisabled={!canUndo} onClick={undo} />
      <Button label="Redo" variant="ghost" isIconOnly tooltip="Redo" icon={<Icon icon={Redo2} size="sm" />} isDisabled={!canRedo} onClick={redo} />
    </>
  );
  const tryIt = (
    <Button label={trying ? 'Back to editing' : 'Try it'} variant="secondary" isIconOnly={isMobile} icon={<Icon icon={trying ? Pencil : MousePointerClick} size="sm" />} onClick={() => setTrying(!trying)} />
  );
  const primary = isTheme
    ? <Button label="Save" variant="primary" clickAction={saveTheme} />
    : <Button label="Get your store" variant="primary" onClick={() => setShipping(true)}>{isMobile ? 'Get it' : 'Get your store'}</Button>;
  const exit = onExit && <Button label="Templates" variant="ghost" isIconOnly={isMobile} icon={<Icon icon={LayoutTemplate} size="sm" />} onClick={onExit} />;

  const panel = (
    <VStack>
      <TabList value={tab} onChange={setTab} layout="fill" hasDivider>
        <Tab value="sections" label="Sections" />
        <Tab value="products" label="Products" />
        <Tab value="look" label="Look" />
        <Tab value="seo" label="SEO" />
      </TabList>
      <Section variant="transparent" padding={4}>
        {tab === 'sections' && <SectionPanel design={design} update={update} selected={section} onSelect={setSection} onAdd={addSection} />}
        {tab === 'products' && <ProductPanel design={design} update={update} selected={product} onSelect={setProduct} />}
        {tab === 'look' && <LookPanel design={design} update={update} onPlay={() => {setPanelOpen(false); setTrying(true);}} />}
        {tab === 'seo' && <SeoPanel design={design} update={update} />}
      </Section>
    </VStack>
  );

  return (
    <>
      <Layout
        height="fill"
        header={
          <LayoutHeader hasDivider padding={2}>
            <Toolbar
              label="Store editor"
              startContent={<HStack gap={2} vAlign="center">{exit}{!isMobile && <Heading level={1} type="display-3" maxLines={1}>{design.name}</Heading>}{!isMobile && <Text type="supporting" color="secondary">{status}</Text>}</HStack>}
              centerContent={isMobile ? undefined : (
                <SegmentedControl label="Preview size" value={viewport} onChange={v => setViewport(v as Viewport)}>
                  <SegmentedControlItem value="desktop" label="Desktop" isLabelHidden icon={<Icon icon={Monitor} size="sm" />} />
                  <SegmentedControlItem value="tablet" label="Tablet" isLabelHidden icon={<Icon icon={Tablet} size="sm" />} />
                  <SegmentedControlItem value="phone" label="Phone" isLabelHidden icon={<Icon icon={Smartphone} size="sm" />} />
                </SegmentedControl>
              )}
              endContent={
                <HStack gap={1} vAlign="center">
                  {history}
                  {tryIt}
                  {isMobile && <Button label="Edit" variant="secondary" isIconOnly icon={<Icon icon={SlidersHorizontal} size="sm" />} onClick={() => setPanelOpen(true)} />}
                  {primary}
                </HStack>
              }
            />
          </LayoutHeader>
        }
        start={isMobile || trying ? undefined : <LayoutPanel hasDivider padding={0} width={360} isScrollable label="Edit your store">{panel}</LayoutPanel>}
        content={
          <LayoutContent padding={isMobile ? 0 : 4} isScrollable={false} style={{background: 'var(--color-background-muted)'}}>
            <Canvas design={design} edit={!trying} selected={section} width={isMobile ? '100%' : WIDTHS[viewport]} onSelect={pickSection} onEdit={onEdit} onOpenProduct={openProduct} onDropBlock={onDropBlock} />
          </LayoutContent>
        }
        footer={isMobile ? undefined : <LayoutFooter hasDivider padding={2}><Credits /></LayoutFooter>}
      />
      {isMobile && panelOpen && <Dialog isOpen onOpenChange={setPanelOpen} variant="fullscreen" padding={0}>
        <Layout
          height="fill"
          header={
            <LayoutHeader hasDivider padding={3}>
              <HStack gap={3} vAlign="center" hAlign="between">
                <Heading level={3}>{design.name}</Heading>
                <Button label="Done" variant="primary" size="sm" icon={<Icon icon={X} size="sm" />} onClick={() => setPanelOpen(false)} />
              </HStack>
            </LayoutHeader>
          }
          content={<LayoutContent padding={0}>{panel}<Divider /><Section variant="transparent" padding={4}><Credits /></Section></LayoutContent>}
        />
      </Dialog>}
      {!isTheme && <ShipDialog isOpen={shipping} onOpenChange={setShipping} onSave={save} design={design} />}
    </>
  );
}
