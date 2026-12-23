import type { StorybookConfig } from '@storybook/react-vite';

const config: StorybookConfig = {
  stories: ['../src/**/*.stories.@(ts|tsx)'],
  // Docs pages, the accessibility panel (axe on every story), and running every story as a test (see vitest.config.ts).
  // Deliberately no hosted visual-testing add-on (Chromatic): it sends screenshots to a paid service; the owner decides that.
  addons: ['@storybook/addon-docs', '@storybook/addon-a11y', '@storybook/addon-vitest'],
  framework: '@storybook/react-vite',
  viteFinal: (viteConfig) => ({
    ...viteConfig,
    // The site's own build (vite.config.ts) is reused for the aliases, SCSS and Tailwind. Leave out what only a deployed site needs:
    // the service worker and the GitHub Pages 404 page.
    plugins: (viteConfig.plugins ?? []).flat(Infinity as 1).filter((plugin) => {
      const name = plugin && typeof plugin === 'object' && 'name' in plugin ? String(plugin.name) : '';
      return !/pwa|add-github-redirect-logic/.test(name);
    }),
    // Served from a sub-folder of the site (/storybook/), so use relative addresses
    base: './',
  }),
};

export default config;
