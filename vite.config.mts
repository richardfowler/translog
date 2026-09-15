import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { cpSync, existsSync } from 'node:fs';
import path from 'node:path';

/**
 * Imagens e PDFs moram em frontend/img e frontend/docs, de onde o Express
 * sempre os serviu. Na Vercel a página sai do CDN e `express.static` não
 * existe, então eles precisam estar DENTRO do build — sem isto, logo, fotos da
 * empresa e as políticas em PDF voltariam 404.
 *
 * Copiar ao fim do build, em vez de mudar as pastas de lugar, deixa o servidor
 * local funcionando exatamente como antes.
 */
function copiarEstaticos(): Plugin {
  return {
    name: 'translog-copiar-estaticos',
    apply: 'build',
    closeBundle() {
      for (const pasta of ['img', 'docs']) {
        const origem = path.resolve(__dirname, 'frontend', pasta);
        if (existsSync(origem)) {
          cpSync(origem, path.resolve(__dirname, 'frontend/dist', pasta), { recursive: true });
        }
      }
    },
  };
}

// O código-fonte do app React vive em web/. O build sai em frontend/dist, que é
// de onde o Express passa a servir quando existe — o frontend Vanilla original
// continua em frontend/ e segue sendo servido enquanto não houver build.
export default defineConfig({
  root: 'web',
  plugins: [react(), tailwindcss(), copiarEstaticos()],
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
