import fs from 'node:fs';
import path from 'node:path';
import { build } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const root = process.cwd();
const distDir = path.resolve(root, 'dist');
const publicDir = path.resolve(root, 'public');

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDir(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

async function run() {
  console.log('[AutoSOP] Pass 1/3: Building Popup & Studio UI...');
  await build({
    configFile: false,
    root,
    base: './',
    publicDir: false,
    plugins: [react(), tailwindcss()],
    build: {
      outDir: distDir,
      emptyOutDir: true,
      target: 'es2022',
      rollupOptions: {
        input: {
          popup: path.resolve(root, 'popup.html'),
          studio: path.resolve(root, 'studio.html'),
        },
      },
    },
  });

  console.log('[AutoSOP] Pass 2/3: Building Background Service Worker...');
  await build({
    configFile: false,
    root,
    publicDir: false,
    build: {
      outDir: distDir,
      emptyOutDir: false,
      target: 'es2022',
      minify: 'esbuild',
      lib: {
        entry: path.resolve(root, 'src/background/index.ts'),
        name: 'AutoSOPBackground',
        formats: ['iife'],
        fileName: () => 'background.js',
      },
      rollupOptions: {
        output: {
          inlineDynamicImports: true,
        },
      },
    },
    define: {
      'process.env.NODE_ENV': JSON.stringify('production'),
    },
  });

  console.log('[AutoSOP] Pass 3/3: Building Content Script...');
  await build({
    configFile: false,
    root,
    publicDir: false,
    build: {
      outDir: distDir,
      emptyOutDir: false,
      target: 'es2022',
      minify: 'esbuild',
      lib: {
        entry: path.resolve(root, 'src/content/index.ts'),
        name: 'AutoSOPContent',
        formats: ['iife'],
        fileName: () => 'content.js',
      },
      rollupOptions: {
        output: {
          inlineDynamicImports: true,
        },
      },
    },
    define: {
      'process.env.NODE_ENV': JSON.stringify('production'),
    },
  });

  console.log('[AutoSOP] Copying manifest.json and icons...');
  copyDir(publicDir, distDir);
  console.log('[AutoSOP] Build complete -> dist/');
}

run().catch((err) => {
  console.error('[AutoSOP] Build failed:', err);
  process.exit(1);
});
