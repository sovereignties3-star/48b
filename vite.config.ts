import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
        'react-window': path.resolve(__dirname, 'src/components/VirtualList.tsx'),
      },
    },
    define: {
      'process.env': {},
    },
    build: {
      sourcemap: false,
      minify: false,
      cssMinify: false,
      chunkSizeWarningLimit: 5000,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules')) {
              if (id.includes('three') || id.includes('@react-three')) {
                return 'vendor-three';
              }
              if (id.includes('monaco-editor') || id.includes('@monaco-editor')) {
                return 'vendor-monaco';
              }
              if (id.includes('lucide-react') || id.includes('react-icons')) {
                return 'vendor-icons';
              }
              return 'vendor';
            }
          },
        },
      },
    },
    optimizeDeps: {
      entries: ['index.html'],
    },
    server: {
      allowedHosts: [
        'four8b-3.onrender.com',
        '.onrender.com',
        'localhost',
        '127.0.0.1',
        '.run.app',
        'aibanking.dev',
      ],
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: false,
      ws: false,
      watch:
        process.env.DISABLE_HMR === 'true'
          ? null
          : {
              ignored: [
                '**/node_modules/**',
                '**/Articles/**',
                '**/packages/**',
                '**/src/packages/**',
                '**/zip/**',
                '**/api-workbench/generated/**',
                '**/.env*',
              ],
            },
    },
  };
});
