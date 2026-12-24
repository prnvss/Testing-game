import {useState} from 'react';
import {HStack, StackItem} from '@astryxdesign/core/Stack';
import {TextInput} from '@astryxdesign/core/TextInput';

const HEX = /^#[0-9a-f]{6}$/i;
const swatch = {
  inlineSize: 'var(--spacing-10)', blockSize: 'var(--spacing-8)', padding: 0, cursor: 'pointer',
  border: 'var(--border-width) solid var(--color-border-emphasized)', borderRadius: 'var(--radius-element)', background: 'var(--color-background-surface)',
};

/** Astryx has no colour input, so this pairs the browser's picker with a hex field. */
export function ColorField({label, value, onChange}: {label: string; value: string; onChange: (v: string) => void}) {
  const [typing, setTyping] = useState<string | null>(null);
  return (
    <HStack gap={2} vAlign="end">
      <input type="color" aria-label={`${label} picker`} value={HEX.test(value) ? value : '#ffffff'} onChange={e => onChange(e.target.value)} style={swatch} />
      <StackItem size="fill">
        <TextInput label={label} value={typing ?? value} onBlur={() => setTyping(null)} onChange={v => {setTyping(v); if (HEX.test(v)) onChange(v.toLowerCase());}} />
      </StackItem>
    </HStack>
  );
}
