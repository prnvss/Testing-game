import {defineTheme} from '@astryxdesign/core/theme';
import {neutralTheme} from '@astryxdesign/theme-neutral/built';
import '@astryxdesign/theme-neutral/theme.css';
// The theme's Google-hosted font is not imported: the studio theme uses the
// system font stack, so the app needs no network access at all.

/** Pro-app dark theme: graphite surfaces, system blue accent, SF type. */
export const studioTheme = defineTheme({
  name: 'motion-studio',
  extends: neutralTheme,
  tokens: {
    '--color-accent': '#0A84FF',
    '--color-accent-muted': '#0A84FF33',
    '--color-text-accent': '#409CFF',
    '--color-icon-accent': '#409CFF',
    '--color-on-accent': '#FFFFFF',
    '--color-background-body': '#161618',
    '--color-background-surface': '#1C1C1E',
    '--color-background-card': '#232326',
    '--color-background-muted': '#2C2C2E',
    '--color-background-popover': '#2C2C2E',
    '--color-text-primary': '#F5F5F7',
    '--color-text-secondary': '#A1A1A6',
    '--color-border': '#FFFFFF14',
    '--color-border-emphasized': '#48484A',
    '--font-family-body': '"SF Pro Text", -apple-system, BlinkMacSystemFont, system-ui, "Inter", "Helvetica Neue", Arial, sans-serif',
    '--font-family-heading': '"SF Pro Display", -apple-system, BlinkMacSystemFont, system-ui, "Inter", "Helvetica Neue", Arial, sans-serif',
  },
  localTokens: {
    '--ms-stage': '#0E0E10',
    '--ms-checker': 'repeating-conic-gradient(#2A2A2E 0% 25%, #1E1E21 0% 50%) 50% / 24px 24px',
    '--ms-track': '#1A1A1C',
    '--ms-track-alt': '#1F1F22',
    '--ms-clip-graphic': '#5E5CE6',
    '--ms-clip-media': '#0A84FF',
    '--ms-clip-adjust': '#FF9F0A',
    '--ms-clip-bg': '#30D158',
    '--ms-playhead': '#FF453A',
    '--ms-keyframe': '#FFD60A',
    '--ms-selection': '#0A84FF',
  },
});
