import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import buttonLoadingPlugin from './button-loading-plugin.js';

export default defineConfig({
  plugins: [buttonLoadingPlugin(), react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5050',
        changeOrigin: true,
      },
      '/uploads-gymweek': {
        target: 'http://localhost:5050',
        changeOrigin: true,
      },
    },
  },
});
