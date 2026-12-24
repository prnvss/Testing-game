import react from '@vitejs/plugin-react'
import {writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {defineConfig} from 'vite'
import {FONTS} from './src/model'
import {ENTRANCES, SECTIONS} from './src/storefront/sections'

const at = (p: string) => fileURLToPath(new URL(p, import.meta.url))
const outDir = at('plugin/store-studio/app')

// Relative base: the same build runs as a static page, inside the WordPress
// plugin and inside every theme the plugin sells.
export default defineConfig({
  root: at('.'),
  base: './',
  plugins: [
    react(),
    {
      // What PHP needs to know: the font stacks, and every block with its settings (for Elementor).
      name: 'store-studio-schema',
      apply: 'build',
      closeBundle: () => writeFileSync(`${outDir}/schema.json`, JSON.stringify({fonts: FONTS, entrances: ENTRANCES, sections: SECTIONS})),
    },
  ],
  build: {outDir, emptyOutDir: true, assetsInlineLimit: 0, rollupOptions: {input: [at('index.html'), at('store.html'), at('blocks.html')]}},
})
