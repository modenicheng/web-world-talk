import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  server: {
    port: 5173,
    host: '127.0.0.1',
  },
  build: {
    // 所有图片资源内联进产物更容易做单文件分发；超过 2MB 的仍单独拷贝
    assetsInlineLimit: 0,
    target: 'es2020',
  },
});
