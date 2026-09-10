import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';

// O código-fonte do app React vive em web/. O build sai em frontend/dist, que é
// de onde o Express passa a servir quando existe — o frontend Vanilla original
// continua em frontend/ e segue sendo servido enquanto não houver build.
export default defineConfig({
  root: 'web',
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': path.resolve(__dirname, 'web/src') },
  },
  build: {
    outDir: '../frontend/dist',
    emptyOutDir: true,
    sourcemap: false,
  },
  server: {
    port: 5173,
    // Em desenvolvimento o Vite serve só o app; API, imagens e PDFs continuam
    // vindo do Express em :3000, exatamente como em produção.
    proxy: {
      '/api':  { target: 'http://localhost:3000', changeOrigin: true },
      '/img':  { target: 'http://localhost:3000', changeOrigin: true },
      '/docs': { target: 'http://localhost:3000', changeOrigin: true },
    },
  },
});
