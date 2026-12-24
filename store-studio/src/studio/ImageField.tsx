import {useState} from 'react';
import {AspectRatio} from '@astryxdesign/core/AspectRatio';
import {Button} from '@astryxdesign/core/Button';
import {ClickableCard} from '@astryxdesign/core/ClickableCard';
import {Dialog, DialogHeader} from '@astryxdesign/core/Dialog';
import {FileInput} from '@astryxdesign/core/FileInput';
import {Grid} from '@astryxdesign/core/Grid';
import {HStack, StackItem, VStack} from '@astryxdesign/core/Stack';
import {Text} from '@astryxdesign/core/Text';
import {TextInput} from '@astryxdesign/core/TextInput';
import {Thumbnail} from '@astryxdesign/core/Thumbnail';
import {imageUrl, SAMPLE_MEDIA} from '../media';
import {api, wp} from '../api';

/** Shrinks a photo in the browser so designs stay light, then stores it in WordPress when allowed. */
async function prepare(file: File): Promise<string> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 1400 / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bmp.width * k);
  canvas.height = Math.round(bmp.height * k);
  canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  const webp = canvas.toDataURL('image/webp', 0.82);
  const data = webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/jpeg', 0.85);
  return wp?.canUpload ? (await api.upload(data, file.name)).url : data;
}

export function ImageField({label, value, onChange}: {label: string; value: string; onChange: (v: string) => void}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const [address, setAddress] = useState('');
  const pick = (v: string) => {
    onChange(v);
    setOpen(false);
    setError('');
    setAddress('');
  };
  const url = imageUrl(value);
  return (
    <VStack gap={1}>
      <Text type="label">{label}</Text>
      <HStack gap={2} vAlign="center">
        {url && <Thumbnail src={url} alt="" label={label} onClick={() => setOpen(true)} />}
        <Button label={url ? `Change ${label.toLowerCase()}` : `Choose ${label.toLowerCase()}`} variant="secondary" size="sm" onClick={() => setOpen(true)}>{url ? 'Change' : 'Choose'}</Button>
        {url && <Button label={`Remove ${label.toLowerCase()}`} variant="ghost" size="sm" onClick={() => onChange('')}>Remove</Button>}
      </HStack>
      {open && <Dialog isOpen onOpenChange={setOpen} width={760} padding={4}>
        <VStack gap={4}>
          <DialogHeader title={label} onOpenChange={setOpen} />
          <FileInput
            label="Upload your own"
            mode="dropzone"
            accept="image/png,image/jpeg,image/webp"
            value={null}
            maxSize={20_000_000}
            onChange={() => undefined}
            changeAction={async f => {
              const file = Array.isArray(f) ? f[0] : f;
              if (!file) return;
              try {
                pick(await prepare(file));
              } catch (e) {
                setError(e instanceof Error && e.message ? e.message : 'That file could not be read as an image.');
              }
            }}
            status={error ? {type: 'error', message: error} : undefined}
          />
          <HStack gap={2} vAlign="end">
            <StackItem size="fill"><TextInput label="Or use an image address" placeholder="https://" value={address} onChange={setAddress} /></StackItem>
            <Button label="Use address" variant="secondary" isDisabled={!/^https?:\/\/.+/.test(address)} onClick={() => pick(address)} />
          </HStack>
          <Text type="label">Sample photos</Text>
          <Grid columns={{minWidth: 110}} gap={2}>
            {SAMPLE_MEDIA.map(name => (
              <ClickableCard key={name} label={name.replace(/-/g, ' ')} padding={0} onClick={() => pick(`media:${name}`)}>
                <AspectRatio ratio={1}><img src={imageUrl(`media:${name}`)} alt="" loading="lazy" /></AspectRatio>
              </ClickableCard>
            ))}
          </Grid>
          <Text type="supporting" color="secondary">Sample photos are credited in your store footer until you replace them.</Text>
        </VStack>
      </Dialog>}
    </VStack>
  );
}
