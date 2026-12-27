import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, screen, userEvent, waitFor, within } from 'storybook/test';
import LanguageMenu from '.';

const meta = {
  title: 'Settings/LanguageMenu',
  component: LanguageMenu,
} satisfies Meta<typeof LanguageMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The round button in the header */
export const HeaderButton: Story = {};
/** The full-width button in Settings, which shows the language's own name */
export const SettingsField: Story = { args: { variant: 'field' }, decorators: [(Story) => <div style={{ width: 320 }}><Story /></div>] };
/** Right to left: Arabic mirrors the layout. Use the Language switch in the toolbar to try the other seven. */
export const Arabic: Story = { args: { variant: 'field' }, globals: { locale: 'ar' }, decorators: [(Story) => <div style={{ width: 320 }}><Story /></div>] };

/**
 * The open menu in Arabic: it is drawn in a portal outside the page, and takes its direction from the site's DirectionProvider
 * (src/i18n/Direction.tsx), so the rows start on the right and the chosen language's mark is at their start.
 */
export const ArabicOpen: Story = {
  globals: { locale: 'ar' },
  // While a Radix menu is open it hides the rest of the page from assistive technology (and it is outside any landmark): see HeroMenu's stories
  parameters: { a11y: { config: { rules: [{ id: 'aria-hidden-focus', enabled: false }, { id: 'region', enabled: false }] } } },
  decorators: [(Story) => <div style={{ minHeight: 420, width: 320 }}><Story /></div>],
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button'));
    await waitFor(() => expect(screen.getByRole('menu')).toBeVisible());
    await expect(screen.getByRole('menu')).toHaveAttribute('dir', 'rtl');
    await expect(getComputedStyle(screen.getByRole('menu')).direction).toBe('rtl');
  },
};
