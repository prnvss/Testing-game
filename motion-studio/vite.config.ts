import react from '@vitejs/plugin-react';
import {defineConfig} from 'vite';

// In dev, API calls go to the local export server (node server/export-server.mjs --dev).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5180,
    proxy: {'/api': {target: 'http://127.0.0.1:5181', changeOrigin: false}},
  },
});
