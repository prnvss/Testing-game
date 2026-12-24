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

interface Props {isOpen: boolean; onOpenChange: (o: boolean) => void; onSave: () => Promise<Saved>}

export function ShipDialog({isOpen, onOpenChange, onSave}: Props) {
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
  const buy = run(async () => {
    const to = api.themeUrl(await onSave());
    // The studio usually sits in an iframe on the site; checkout needs the whole window.
    (window.top ?? window).location.assign(to);
  });
  const download = run(async () => {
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
            <ListItem label="The same editor inside your WordPress admin" />
            <ListItem label="Your products, ready to load into WooCommerce" />
            <ListItem label="A step-by-step setup guide, from upload to first sale" />
          </List>
          {wp?.freeTheme ? (
            <HStack><Button label="Download the theme" variant="primary" clickAction={download} /></HStack>
          ) : wp?.sellingTheme ? (
            <HStack gap={3} vAlign="center"><Button label={`Buy the theme, ${wp.priceLabel}`} variant="primary" clickAction={buy} /></HStack>
          ) : (
            <Banner
              status="info"
              title={wp ? 'Theme sales are not ready yet' : 'Downloads run on your WordPress site'}
              description={wp ? (wp.adminUrl ? 'Charging is on, but WooCommerce has to be active and the price above zero.' : 'Please check back soon.') : 'This is the demo. In the plugin, a button here builds the theme from your design. It is free until you switch on charging.'}
              endContent={wp?.adminUrl ? <Link href={wp.adminUrl} target="_top">Open settings</Link> : undefined}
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
