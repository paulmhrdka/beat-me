import { svelte } from '@sveltejs/vite-plugin-svelte'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [
    svelte(),
    VitePWA({
      registerType: 'prompt',
      workbox: { globPatterns: ['**/*.{html,js,css,woff2,png}'] },
      manifest: {
        name: 'Paradido',
        short_name: 'Paradido',
        description: 'Sticking metronome',
        display: 'standalone',
        background_color: '#141110',
        theme_color: '#141110',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },
    }),
  ],
  test: { include: ['src/**/*.test.ts'] },
})
