import react from '@vitejs/plugin-react'
import { defineConfig } from 'electron-vite'

const POLICY = "default-src 'self'; style-src 'self' 'unsafe-inline'"

export default defineConfig({
  main: { build: { rollupOptions: { input: 'electron/main/index.ts' } } },
  preload: {
    build: {
      rollupOptions: {
        input: 'electron/preload/index.ts',
        // A sandboxed preload script has to be CommonJS.
        output: { format: 'cjs', entryFileNames: 'index.cjs' },
      },
    },
  },
  renderer: {
    root: 'app',
    plugins: [
      react(),
      {
        // Only in the build: the dev server's hot reload needs inline scripts.
        name: 'content-security-policy',
        apply: 'build',
        transformIndexHtml: () => [
          { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: POLICY } },
        ],
      },
    ],
    build: { rollupOptions: { input: 'app/index.html' } },
  },
})
