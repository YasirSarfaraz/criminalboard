import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  /*
    GitHub Pages serves this project from /criminalboard/, so the production
    build needs that prefix on every asset URL. Dev stays at the root — using
    the prefix locally would break `npm run dev`.
  */
  base: process.env.NODE_ENV === 'production' ? '/criminalboard/' : '/',
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      // Mirrors the `paths` entry in tsconfig.json.
      '@': new URL('./src', import.meta.url).pathname,
    },
  },
  build: {
    target: 'es2022',
    rollupOptions: {
      output: {
        // three is large and stable; giving it its own chunk keeps returning
        // visitors from re-downloading it on every app change.
        manualChunks(id: string) {
          if (id.includes('node_modules/three')) return 'three'
          if (id.includes('node_modules/@react-three')) return 'r3f'
          return undefined
        },
      },
    },
  },
})
