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
import {buildPack, savePack} from './pack';

interface Props {isOpen: boolean; onOpenChange: (o: boolean) => void; onSave: () => Promise<Saved>; design: Design}

export function ShipDialog({isOpen, onOpenChange, onSave, design}: Props) {
  const [url, setUrl] = useState('');
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const run = (fn: () => Promise<void>) => async () => {
    setError('');
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong. Please try again.');
    }
  };
  const buy = run(async () => {
    const to = api.themeUrl(await onSave());
    // The studio usually sits in an iframe on the site; checkout needs the whole window.
    (window.top ?? window).location.assign(to);
  });
  const download = run(async () => {
    if (!wp) return setDone(await savePack(await buildPack(design)));
    window.location.assign(api.themeUrl(await onSave()));
  });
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
          {!wp || wp.freeTheme ? (
            <VStack gap={3}>
              <HStack><Button label="Download the theme" variant="primary" clickAction={download} /></HStack>
              {done && <Banner status="success" title="Your theme is on its way" description="Unzip it and open START-HERE.html. It walks you through installing the theme and WooCommerce." />}
            </VStack>
          ) : wp.sellingTheme ? (
            <HStack gap={3} vAlign="center"><Button label={`Buy the theme, ${wp.priceLabel}`} variant="primary" clickAction={buy} /></HStack>
          ) : (
            <Banner
              status="info"
              title="Theme sales are not ready yet"
              description={wp.adminUrl ? 'Charging is on, but WooCommerce has to be active and the price above zero.' : 'Please check back soon.'}
              endContent={wp.adminUrl ? <Link href={wp.adminUrl} target="_top">Open settings</Link> : undefined}
            />
          )}
          {wp?.sellingTheme && <Text type="supporting" color="secondary">The download unlocks as soon as your payment clears.</Text>}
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
