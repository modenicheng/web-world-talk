import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  server: {
    port: 5173,
    host: '127.0.0.1',
  },
  build: {
    // 图片资源不内联，保持产物可分发；需要单文件时再调
    assetsInlineLimit: 0,
    target: 'es2020',
  },
});
