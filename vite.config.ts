import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    dedupe: ['react', 'react-dom'],
  },
  optimizeDeps: {
    entries: ['index.html', 'src/main.tsx'],
    include: ['react', 'react-dom', 'react/jsx-runtime', 'react/jsx-dev-runtime', 'lucide-react'],
  },
  server: {
    port: 3000,
    host: '0.0.0.0',
    hmr: false,
    watch: {
      ignored: [
        '**/node_modules/**',
        '**/dist/**',
        '**/packages/**',
        '**/src/packages/**',
        '**/war/**',
        '**/pdf/**',
        '**/api-workbench/**',
        '**/zip/**',
        '**/Articles/**',
        '**/The Obsidian Archive/**',
      ],
    },
  },
});
