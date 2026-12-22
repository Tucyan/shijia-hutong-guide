import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * 不侵入安卓工程的轻量 React Native Web 预览配置
 * - 仅在 npm run web / build:web 时使用，不改动 android/、metro.config.js、babel.config.js 或 index.js
 * - 浏览器端将 `react-native` 映射至 `react-native-web`，与 Android 端复用同一套 src/ 组件
 */
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      'react-native': 'react-native-web',
    },
    dedupe: ['react', 'react-dom'],
    extensions: [
      '.web.tsx',
      '.web.ts',
      '.web.jsx',
      '.web.js',
      '.tsx',
      '.ts',
      '.jsx',
      '.js',
      '.json',
    ],
  },
  define: {
    global: 'globalThis',
    __DEV__: JSON.stringify(process.env.NODE_ENV !== 'production'),
    'process.env.NODE_ENV': JSON.stringify(process.env.NODE_ENV ?? 'development'),
  },
  optimizeDeps: {
    esbuildOptions: {
      resolveExtensions: [
        '.web.tsx',
        '.web.ts',
        '.web.jsx',
        '.web.js',
        '.tsx',
        '.ts',
        '.jsx',
        '.js',
      ],
    },
  },
  build: {
    outDir: 'dist-web',
    emptyOutDir: true,
  },
  server: {
    port: 5173,
    open: false,
  },
});
