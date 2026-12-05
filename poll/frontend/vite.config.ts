import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    rollupOptions: { input: { vote: 'vote/index.html', board: 'board/index.html' } },
  },
  appType: 'mpa',
  server: {
    host: '127.0.0.1',
    port: 5174,
    strictPort: true,
    proxy: { '/api/poll': 'http://127.0.0.1:8766' },
  },
});
