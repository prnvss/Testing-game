import react from '@vitejs/plugin-react'
import {fileURLToPath} from 'node:url'
import {defineConfig} from 'vite'

const at = (p: string) => fileURLToPath(new URL(p, import.meta.url))

// Relative base: the same build runs as a static page, inside the WordPress
// plugin and inside every theme the plugin sells.
export default defineConfig({
  root: at('.'),
  base: './',
  plugins: [react()],
  build: {outDir: at('plugin/store-studio/app'), emptyOutDir: true, assetsInlineLimit: 0, rollupOptions: {input: [at('index.html'), at('store.html')]}},
})
