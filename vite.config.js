import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import buttonLoadingPlugin from './button-loading-plugin.js';
import securityPlugin, { COMMON_HEADERS, buildCsp, assertSafeEnv } from './security-plugin.js';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const target = env.DEV_API_TARGET || 'http://localhost:5050';
  const proxy = {
    '/api': { target, changeOrigin: true },
    '/uploads-gymweek': { target, changeOrigin: true },
  };
  const { 'Strict-Transport-Security': _hsts, ...devHeaders } = COMMON_HEADERS;

  return {
    plugins: [securityPlugin(env), buttonLoadingPlugin(), react()],
    server: {
      port: 5173,
      proxy,
      headers: devHeaders,
      fs: { strict: true, deny: ['.env', '.env.*', '*.{crt,pem,key}', '**/.git/**'] },
    },
    preview: {
      proxy,
      headers: { ...devHeaders, 'X-Frame-Options': 'DENY', 'Content-Security-Policy': buildCsp(assertSafeEnv(env)).replace(' upgrade-insecure-requests;', '') },
    },
    build: {
      sourcemap: false,
      rollupOptions: {
        output: {
          manualChunks: {
            react: ['react', 'react-dom', 'react-router-dom'],
            charts: ['recharts'],
            motion: ['framer-motion'],
          },
        },
      },
    },
  };
});
