import {useState} from 'react';
import {Banner} from '@astryxdesign/core/Banner';
import {Button} from '@astryxdesign/core/Button';
import {Dialog, DialogHeader} from '@astryxdesign/core/Dialog';
import {Divider} from '@astryxdesign/core/Divider';
import {Link} from '@astryxdesign/core/Link';
import {List, ListItem} from '@astryxdesign/core/List';
import {HStack, VStack} from '@astryxdesign/core/Stack';
import {Heading, Text} from '@astryxdesign/core/Text';
import {api, wp, type Saved} from '../api';
import type {Design} from '../model';
import {GetTheme} from './GetTheme';
import {buildPack} from './pack';

interface Props {isOpen: boolean; onOpenChange: (o: boolean) => void; onSave: () => Promise<Saved>; design: Design}

export function ShipDialog({isOpen, onOpenChange, onSave, design}: Props) {
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  const run = (fn: () => Promise<void>) => async () => {
    setError('');
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong. Please try again.');
    }
  };
  const publish = run(async () => {
    setUrl((await api.publish(await onSave())).url);
  });
  return (
    <Dialog isOpen={isOpen} onOpenChange={onOpenChange} width={560} padding={5}>
      <VStack gap={4}>
        <DialogHeader title="Get your store" subtitle="Take the design you just made to your own WordPress site." onOpenChange={onOpenChange} />
        {error && <Banner status="error" title={error} />}
        <VStack gap={3}>
          <Heading level={4}>WordPress theme</Heading>
          <List listStyle="disc">
            <ListItem label="Your design as an installable theme" />
            <ListItem label="The same editor inside your WordPress admin, with Elementor blocks if you prefer it" />
            <ListItem label="Your products, ready to load into WooCommerce" />
            <ListItem label="Booking, order and sign-up emails" />
            <ListItem label="A full setup guide with pictures, from upload to Google" />
          </List>
          <GetTheme onSave={onSave} build={() => buildPack(design)} onError={setError} />
        </VStack>
        {wp?.canPublish && (
          <>
            <Divider />
            <VStack gap={3}>
              <Heading level={4}>Publish on this site</Heading>
              <Text>Puts the store live as a page here. Only your team can do this.</Text>
              <HStack gap={3} vAlign="center">
                <Button label={url ? 'Update page' : 'Publish'} variant="secondary" clickAction={publish} />
                {url && <Link href={url} target="_blank" isExternalLink>View the live store</Link>}
              </HStack>
            </VStack>
          </>
        )}
      </VStack>
    </Dialog>
  );
}
