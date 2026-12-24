import path from 'node:path'
import { defineConfig } from 'vitest/config'
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin'
import { playwright } from '@vitest/browser-playwright'

// TMDB dates are plain "YYYY-MM-DD" strings. Running west of Greenwich makes any code that parses them as UTC
// midnight show the previous day, so the date tests would catch that mistake.
process.env.TZ = 'America/Los_Angeles'

const alias = { '@': path.resolve(import.meta.dirname, './src') }

export default defineConfig({
  resolve: { alias },
  test: {
    projects: [
      {
        // Plain logic, in Node: `yarn test`
        extends: true,
        test: {
          name: 'unit',
          environment: 'node',
          include: ['src/**/*.test.ts', 'scripts/**/*.test.ts'],
          // The vendored TMDB client has its own (network) tests
          exclude: ['src/modules/**', 'node_modules/**'],
          restoreMocks: true,
          unstubGlobals: true,
        },
      },
      {
        // Every story, rendered in a real browser and checked for accessibility violations: `yarn test:stories`.
        // Rendering errors and axe violations fail it, so a story cannot rot unnoticed.
        extends: true,
        plugins: [storybookTest({ configDir: path.join(import.meta.dirname, '.storybook') })],
        test: {
          name: 'stories',
          browser: { enabled: true, headless: true, provider: playwright({}), instances: [{ browser: 'chromium' }] },
        },
      },
    ],
  },
})
