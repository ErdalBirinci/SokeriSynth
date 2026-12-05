import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// GitHub Pages serves project sites from /SokeriSynth/.
// Local development stays at the root so the preview is easy to open.
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/SokeriSynth/' : '/',
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 5173,
  },
  build: {
    target: 'es2022',
    sourcemap: false,
  },
}));
