import {AspectRatio} from '@astryxdesign/core/AspectRatio';
import {Button} from '@astryxdesign/core/Button';
import {ClickableCard} from '@astryxdesign/core/ClickableCard';
import {Divider} from '@astryxdesign/core/Divider';
import {Grid} from '@astryxdesign/core/Grid';
import {Layout, LayoutContent} from '@astryxdesign/core/Layout';
import {Link} from '@astryxdesign/core/Link';
import {HStack, VStack} from '@astryxdesign/core/Stack';
import {Heading, Text} from '@astryxdesign/core/Text';
import type {Design} from '../model';
import {appUrl} from '../media';
import {blankDesign, TEMPLATES} from '../templates';
import {Library} from './Library';

export function Gallery({draft, onPick}: {draft: string; onPick: (d: Design | null) => void}) {
  return (
    <Layout
      height="fill"
      contentWidth={1240}
      content={
        <LayoutContent padding={6}>
          <VStack gap={8} paddingBlock={6}>
            <VStack gap={4} maxWidth={720}>
              <Heading level={1} type="display-1">Build a store you would shop at.</Heading>
              <Text type="large" color="secondary">Pick a starting point, drag in blocks from any other style, add your products, and take it to WordPress.</Text>
              <HStack gap={2} wrap="wrap">
                {draft && <Button label={`Continue ${draft}`} variant="primary" onClick={() => onPick(null)} />}
                <Button label="Start nearly empty" variant="secondary" onClick={() => onPick(blankDesign())} />
              </HStack>
            </VStack>
            <Grid columns={{minWidth: 320, max: 3}} gap={6}>
              {TEMPLATES.map(t => (
                <ClickableCard key={t.id} label={`Start with ${t.name}`} padding={0} onClick={() => onPick(t.make())}>
                  <VStack>
                    <AspectRatio ratio={4 / 3}><img src={appUrl(`previews/${t.id}.jpg`)} alt={`${t.name} template`} style={{objectPosition: 'top'}} /></AspectRatio>
                    <VStack gap={1} padding={4}>
                      <Heading level={3}>{t.name}</Heading>
                      <Text>{t.blurb}</Text>
                      <Text type="supporting" color="secondary">{t.suits}</Text>
                    </VStack>
                  </VStack>
                </ClickableCard>
              ))}
            </Grid>
            <Library />
            <Divider />
            <Credits />
          </VStack>
        </LayoutContent>
      }
    />
  );
}

export function Credits() {
  return (
    <HStack gap={4} wrap="wrap" paddingBlock={2}>
      <Text type="supporting" color="secondary">
        Sample photography: <Link href="https://www.pexels.com/license/" target="_blank" type="supporting">Pexels photographers</Link>. Sample apparel: <Link href="https://github.com/medusajs/medusa" target="_blank" type="supporting">Medusa demo store</Link>.
      </Text>
      <Text type="supporting" color="secondary">
        Layouts inspired by Rhode, Mecca, Culture Kings, Stripe, Apple, Princess Polly, LEGO, danilodemarco.com and codeofsagar. Not affiliated with any of them; sample brands and prices are made up.
      </Text>
    </HStack>
  );
}
