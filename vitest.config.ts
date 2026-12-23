import path from 'node:path'
import { defineConfig } from 'vitest/config'

// TMDB dates are plain "YYYY-MM-DD" strings. Running west of Greenwich makes any code that parses them as UTC
// midnight show the previous day, so the date tests would catch that mistake.
process.env.TZ = 'America/Los_Angeles'

export default defineConfig({
  resolve: {
    alias: { '@': path.resolve(import.meta.dirname, './src') },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'scripts/**/*.test.ts'],
    // The vendored TMDB client has its own (network) tests
    exclude: ['src/modules/**', 'node_modules/**'],
    restoreMocks: true,
    unstubGlobals: true,
  },
})
