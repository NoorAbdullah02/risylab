import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';

export default defineConfig(() => ({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
  server: {
    port: 3000,
    host: '127.0.0.1',
    // The API runs on its own port in development; production serves both from backend/.
    proxy: {
      '/api': { target: 'http://127.0.0.1:8787', changeOrigin: false },
      '/media': { target: 'http://127.0.0.1:8787', changeOrigin: false },
    },
    hmr: process.env.DISABLE_HMR !== 'true',
    watch: process.env.DISABLE_HMR === 'true' ? null : {},
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    chunkSizeWarningLimit: 800,
    rollupOptions: {
      output: {
        // Framework and animation code change far less often than pages, so
        // they get their own long-lived cache entries.
        manualChunks: {
          react: ['react', 'react-dom'],
          motion: ['motion/react', 'motion-dom'],
          icons: ['lucide-react'],
        },
      },
    },
  },
}));
