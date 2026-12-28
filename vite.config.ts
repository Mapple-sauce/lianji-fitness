import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// Local builds stay at /. GitHub Actions sets LIANJI_BASE=/<repo>/ for Pages.
const configuredBase = process.env.LIANJI_BASE ?? '/'
const base = configuredBase.endsWith('/') ? configuredBase : `${configuredBase}/`

export default defineConfig({
  base,
  // Temporary HTTPS tunnels used to open the built PWA on the phone.
  // Vite rejects unknown Host headers by default (DNS rebinding protection).
  server: {
    allowedHosts: ['.free.pinggy.net', '.run.pinggy-free.link'],
  },
  preview: {
    allowedHosts: ['.free.pinggy.net', '.run.pinggy-free.link'],
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon-white.svg', 'icons/icon-192-white.png', 'icons/icon-512-white.png', 'icons/icon-maskable-512-white.png'],
      manifest: {
        name: '练记 — 健身记录',
        short_name: '练记',
        description: '把每一次训练，记成看得见的进步。',
        lang: 'zh-CN',
        start_url: base,
        scope: base,
        display: 'standalone',
        orientation: 'portrait',
        theme_color: '#F4EFE4',
        background_color: '#F4EFE4',
        icons: [
          { src: `${base}icons/icon-192-white.png`, sizes: '192x192', type: 'image/png' },
          { src: `${base}icons/icon-512-white.png`, sizes: '512x512', type: 'image/png' },
          { src: `${base}icons/icon-maskable-512-white.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webp,ico,woff,woff2}'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
      },
    }),
  ],
})
