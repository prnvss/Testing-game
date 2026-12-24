import {useEffect, useRef} from 'react';
import {VStack} from '@astryxdesign/core/Stack';
import type {Design} from '../model';
import {Storefront} from '../storefront/storefront';
import {wp} from '../api';

interface Props {
  design: Design;
  edit: boolean;
  selected: string;
  width: string;
  onSelect: (id: string) => void;
  onEdit: (id: string, path: string, text: string) => void;
  onOpenProduct: (id: string) => void;
  onDropBlock: (what: string, before: string) => void;
}

/** Hosts the same storefront that is published, so what you edit is what ships. */
export function Canvas({design, edit, selected, width, ...handlers}: Props) {
  const host = useRef<HTMLElement>(null);
  const store = useRef<Storefront | null>(null);
  const live = useRef(handlers);
  useEffect(() => {live.current = handlers;});
  const first = useRef({design, edit});
  const fromCanvas = useRef('');

  useEffect(() => {
    const s = new Storefront(host.current!, first.current.design, {
      edit: first.current.edit,
      note: wp?.note,
      onSelect: id => {fromCanvas.current = id; live.current.onSelect(id);},
      onEdit: (...a) => live.current.onEdit(...a),
      onOpenProduct: id => live.current.onOpenProduct(id),
      onDropBlock: (...a) => live.current.onDropBlock(...a),
    });
    store.current = s;
    return () => {s.destroy(); store.current = null;};
  }, []);
  useEffect(() => store.current?.setOptions({edit}), [edit]);
  useEffect(() => store.current?.update(design), [design]);
  useEffect(() => {
    store.current?.select(selected, !!selected && fromCanvas.current !== selected);
    fromCanvas.current = '';
  }, [selected]);

  return (
    <VStack
      ref={host}
      height="100%"
      style={{inlineSize: width, maxInlineSize: '100%', marginInline: 'auto', borderRadius: 'var(--radius-container)', overflow: 'hidden', boxShadow: 'var(--shadow-med)', transition: 'inline-size var(--duration-medium) var(--ease-standard)'}}
    />
  );
}
