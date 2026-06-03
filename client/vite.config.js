import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: '/',
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    origin: 'http://127.0.0.1:5173',
    hmr: {
      protocol: 'ws',
      host: '127.0.0.1',
      port: 5173,
    },
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
      '/socket.io': {
        target: 'http://localhost:5000',
        ws: true,
      },
    },
  },
  optimizeDeps: {
    include: ['@monaco-editor/react', 'monaco-editor'],
    exclude: ['@tensorflow/tfjs', '@tensorflow-models/face-detection'],
  },
  build: {
    outDir: 'dist',
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      external: ['@mediapipe/face_detection'],
      output: {
        manualChunks: (id) => {
          if (id.includes('node_modules')) {
            if (id.includes('react-dom') || id.includes('react-router-dom')) return 'vendor';
            if (id.includes('@reduxjs') || id.includes('react-redux')) return 'redux';
            if (id.includes('recharts')) return 'charts';
            if (id.includes('@monaco-editor') || id.includes('monaco-editor')) return 'editor';
            if (id.includes('framer-motion')) return 'motion';
            if (id.includes('react')) return 'vendor';
          }
        },
      },
    },
  },
});
