import {useState} from 'react';
import {Banner} from '@astryxdesign/core/Banner';
import {Button} from '@astryxdesign/core/Button';
import {Link} from '@astryxdesign/core/Link';
import {HStack, VStack} from '@astryxdesign/core/Stack';
import {Text} from '@astryxdesign/core/Text';
import {api, wp, type Saved} from '../api';
import {savePack} from './pack';

interface Props {
  /** Stores what is being taken on the site, and returns its key. */
  onSave: () => Promise<Saved>;
  /** Makes the zip in the browser, for the standalone demo. */
  build: () => Promise<{filename: string; data: Blob}>;
  onError: (message: string) => void;
}

/** Download while themes are free, buy once the site owner charges. */
export function GetTheme({onSave, build, onError}: Props) {
  const [done, setDone] = useState(false);
  const run = (fn: () => Promise<void>) => async () => {
    onError('');
    try {
      await fn();
    } catch (e) {
      onError(e instanceof Error ? e.message : 'Something went wrong. Please try again.');
    }
  };
  const buy = run(async () => {
    const to = api.themeUrl(await onSave());
    // The studio usually sits in an iframe on the site; checkout needs the whole window.
    (window.top ?? window).location.assign(to);
  });
  const download = run(async () => {
    if (!wp) return setDone(await savePack(await build()));
    window.location.assign(api.themeUrl(await onSave()));
  });
  if (!wp || wp.freeTheme) {
    return (
      <VStack gap={3}>
        <HStack><Button label="Download the theme" variant="primary" clickAction={download} /></HStack>
        {done && <Banner status="success" title="Your theme is on its way" description="Unzip it and open START-HERE.html. It walks you through installing the theme and WooCommerce." />}
      </VStack>
    );
  }
  if (wp.sellingTheme) {
    return (
      <VStack gap={3}>
        <HStack><Button label={`Buy the theme, ${wp.priceLabel}`} variant="primary" clickAction={buy} /></HStack>
        <Text type="supporting" color="secondary">The download unlocks as soon as your payment clears.</Text>
      </VStack>
    );
  }
  return (
    <Banner
      status="info"
      title="Theme sales are not ready yet"
      description={wp.adminUrl ? 'Charging is on, but WooCommerce has to be active and the price above zero.' : 'Please check back soon.'}
      endContent={wp.adminUrl ? <Link href={wp.adminUrl} target="_top">Open settings</Link> : undefined}
    />
  );
}
