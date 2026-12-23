import path from "path"
import { defineConfig, loadEnv } from 'vite'
import reactPlugin from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig((config) => {
  const {/*command,*/ mode} = config
  const env = loadEnv(mode, process.cwd())
  // Always end with a slash: index.html builds URLs as %BASE_URL%file, so "/repo" would give "/repofile"
  const basepath = `${(env.VITE_WEB_BASEPATH || '').replace(/\/+$/, '')}/`;

  return {
    base: basepath,
    plugins: [
      reactPlugin(),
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
