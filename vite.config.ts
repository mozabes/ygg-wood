import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  plugins: [react()],
  server: { port: 5202, strictPort: true, host: '127.0.0.1' },
  // ygg-ui is a linked folder with its own node_modules; keep one copy of React.
  resolve: { dedupe: ['react', 'react-dom'] },
});
