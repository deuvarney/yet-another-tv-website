import { useEffect } from 'react';
import type { Decorator, Preview } from '@storybook/react-vite';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { store } from '../src/store/configureStore';
import { LOCALES, setLocale, type LocaleCode } from '../src/i18n';
import { SiteDirection } from '../src/i18n/Direction';

// The same global styles as the app (src/main.tsx), so stories look like the site and not like an unstyled page
import '../src/index.css';
import '../src/uiComponents/AppContainer/styles.scss';

/** Calm mode switch. Stories read the same attribute the app sets, so what you see here is what the site does. */
function ApplyCalm({ calm }: { calm: 'auto' | 'on' | 'off' }) {
  useEffect(() => {
    const html = document.documentElement;
    if (calm === 'auto') { html.removeAttribute('data-calm'); } else { html.dataset.calm = calm; }
  }, [calm]);
  return null;
}

const withCalm: Decorator = (Story, context) => (
  <><ApplyCalm calm={context.globals.calm as 'auto' | 'on' | 'off'} /><Story /></>
);

/** The providers the app has around every component */
const withProviders: Decorator = (Story) => (
  <Provider store={store}>
    <SiteDirection>
    <MemoryRouter>
      {/* The page surface the components sit on in the app (its background colour comes from this class) */}
      <div className="AppContainer" style={{ minHeight: 0, height: 'auto', padding: 16, display: 'block' }}>
        <Story />
      </div>
    </MemoryRouter>
    </SiteDirection>
  </Provider>
);

const preview: Preview = {
  tags: ['autodocs'],
  decorators: [withProviders, withCalm],
  // The language is chosen before the story draws, so it never flashes English first. The app's own setLocale also sets the page's
  // lang and dir, so choosing Arabic flips the layout exactly as it does on the site.
  loaders: [async ({ globals }) => { await setLocale(globals.locale as LocaleCode, false); return {}; }],
  globalTypes: {
    locale: {
      description: 'Language of the site (Arabic also flips the layout to right-to-left)',
      toolbar: { title: 'Language', icon: 'globe', items: LOCALES.map((entry) => ({ value: entry.code, title: entry.name })), dynamicTitle: true },
    },
    calm: {
      description: 'Calm mode: no moving or auto-advancing content',
      toolbar: { title: 'Motion', icon: 'lightning', items: [{ value: 'auto', title: 'Follow the device' }, { value: 'on', title: 'Calm' }, { value: 'off', title: 'Animated' }], dynamicTitle: true },
    },
  },
  // Calm by default: stories show states, and mid-animation colours make accessibility checks flaky. Switch to "Animated" in the toolbar to see motion.
  initialGlobals: { locale: 'en', calm: 'on' },
  parameters: {
    backgrounds: { disabled: true },
    layout: 'centered',
    controls: { matchers: { color: /(background|color)$/i, date: /Date$/i } },
    // Fail the story test on accessibility violations, not only show them in the panel
    a11y: { test: 'error' },
  },
};

export default preview;
