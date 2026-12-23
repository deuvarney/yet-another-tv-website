import { useEffect } from 'react';
import type { Decorator, Preview } from '@storybook/react-vite';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { store } from '../src/store/configureStore';

// The same global styles as the app (src/main.tsx), so stories look like the site and not like an unstyled page
import '../src/index.css';
import '../src/uiComponents/AppContainer/styles.scss';

/** Toolbar switches. Stories read the same attributes the app sets, so what you see here is what the site does. */
function ApplyGlobals({ direction, calm }: { direction: 'ltr' | 'rtl'; calm: 'auto' | 'on' | 'off' }) {
  useEffect(() => {
    const html = document.documentElement;
    html.dir = direction;
    if (calm === 'auto') { html.removeAttribute('data-calm'); } else { html.dataset.calm = calm; }
  }, [direction, calm]);
  return null;
}

const withGlobals: Decorator = (Story, context) => {
  const { direction, calm } = context.globals as { direction: 'ltr' | 'rtl'; calm: 'auto' | 'on' | 'off' };
  return <><ApplyGlobals direction={direction} calm={calm} /><Story /></>;
};

/** The providers the app has around every component */
const withProviders: Decorator = (Story) => (
  <Provider store={store}>
    <MemoryRouter>
      {/* The page surface the components sit on in the app (its background colour comes from this class) */}
      <div className="AppContainer" style={{ minHeight: 0, height: 'auto', padding: 16, display: 'block' }}>
        <Story />
      </div>
    </MemoryRouter>
  </Provider>
);

const preview: Preview = {
  tags: ['autodocs'],
  decorators: [withProviders, withGlobals],
  globalTypes: {
    direction: {
      description: 'Text direction (right-to-left languages such as Arabic)',
      toolbar: { title: 'Direction', icon: 'transfer', items: [{ value: 'ltr', title: 'Left to right' }, { value: 'rtl', title: 'Right to left' }], dynamicTitle: true },
    },
    calm: {
      description: 'Calm mode: no moving or auto-advancing content',
      toolbar: { title: 'Motion', icon: 'lightning', items: [{ value: 'auto', title: 'Follow the device' }, { value: 'on', title: 'Calm' }, { value: 'off', title: 'Animated' }], dynamicTitle: true },
    },
  },
  // Calm by default: stories show states, and mid-animation colours make accessibility checks flaky. Switch to "Animated" in the toolbar to see motion.
  initialGlobals: { direction: 'ltr', calm: 'on' },
  parameters: {
    backgrounds: { disabled: true },
    layout: 'centered',
    controls: { matchers: { color: /(background|color)$/i, date: /Date$/i } },
    // Fail the story test on accessibility violations, not only show them in the panel
    a11y: { test: 'error' },
  },
};

export default preview;
