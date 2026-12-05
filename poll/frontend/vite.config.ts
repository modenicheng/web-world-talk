import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    rollupOptions: { input: { vote: 'vote/index.html', board: 'board/index.html' } },
  },
  appType: 'mpa',
  // API responses carry FastAPI's read-only CORS policy, not Vite's localhost defaults.
  server: {
    cors: false,
    host: '127.0.0.1',
    port: 5174,
    strictPort: true,
    proxy: {
      '/api/poll': {
        target: 'http://127.0.0.1:8766',
        configure(proxy) {
          proxy.on('proxyRes', (upstream, _request, downstream) => {
            if (upstream.headers['content-type']?.startsWith('text/event-stream')) {
              upstream.once('aborted', () => downstream.destroy());
            }
          });
        },
      },
    },
  },
});
