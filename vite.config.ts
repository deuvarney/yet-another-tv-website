import path from "path"
import { readFileSync } from "node:fs"
import { defineConfig, loadEnv } from 'vite'
import reactPlugin from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// The site's version (package.json), available to the app as __APP_VERSION__ (src/utils/version.ts)
const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string }

// https://vite.dev/config/
export default defineConfig((config) => {
  const {/*command,*/ mode} = config
  const env = loadEnv(mode, process.cwd())
  // Always end with a slash: index.html builds URLs as %BASE_URL%file, so "/repo" would give "/repofile"
  const basepath = `${(env.VITE_WEB_BASEPATH || '').replace(/\/+$/, '')}/`;

  return {
    base: basepath,
    define: { __APP_VERSION__: JSON.stringify(version) },
    plugins: [
      reactPlugin(),
      // Installable and usable offline: the worker is src/sw.ts, which this plugin builds and gives the list of files to save
      VitePWA({
        strategies: 'injectManifest',
        srcDir: 'src',
        filename: 'sw.ts',
        registerType: 'prompt', // a new version waits until the visitor reloads (UpdateNotice)
        injectRegister: false, // registered by UpdateNotice, in production only
        manifest: {
          id: basepath,
          name: 'Yet Another TV Website',
          short_name: 'YATW',
          description: 'Browse trending and popular TV shows, seasons, episodes, cast and what airs next. Powered by TMDB.',
          theme_color: '#262a38',
          background_color: '#262a38',
          display: 'standalone',
          icons: [
            { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
            { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
            { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        injectManifest: {
          // Saved when the worker installs: the app and its icons. Not the 1200x630 preview image (only crawlers want it),
          // the 404 page, or the demo snapshot (thousands of files, added at deploy: saved as it is used instead).
          globPatterns: ['**/*.{js,css,html,svg,png,ico}'],
          globIgnores: ['404.html', 'og-image.png', 'demo-data/**'],
        },
      }),
      {
        name: 'add-github-redirect-logic',
        apply: 'build', // Only run this plugin in 'build' mode not when dev serving
        closeBundle() {
          import('./scripts/generate404Redirect.ts').then(({ postBuildSteps }) => {
            postBuildSteps(env)
          })
        }
      }
    ],
    build: {
      rollupOptions: {
        output: {
          // Third-party code changes rarely, so keep it in stable chunks the browser can cache across deploys
          manualChunks(id) {
            if (!id.includes('node_modules')) return undefined
            if (/node_modules\/(react|react-dom|react-router|react-router-dom|scheduler)\//.test(id)) return 'vendor-react'
            if (/node_modules\/(@radix-ui|lucide-react|embla-carousel|embla-carousel-react|@floating-ui|react-remove-scroll|aria-hidden)/.test(id)) return 'vendor-ui'
            if (/node_modules\/(@reduxjs|redux|react-redux|immer|reselect|redux-thunk)\//.test(id)) return 'vendor-state'
            return undefined
          },
        },
      },
    },
    resolve: {
      alias: {
        "@": path.resolve(import.meta.dirname, "./src"),
      },
    },
  }
})
