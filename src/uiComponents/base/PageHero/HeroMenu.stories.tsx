import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, screen, userEvent, waitFor, within } from 'storybook/test';
import { HeroMenu, type HeroMenuItem } from './trail';

const seasons: HeroMenuItem[] = [
  { key: 1, to: '/show/1/season/1', label: 'Season 1', meta: '4 episodes · 2025 · ★ 8.0', active: true },
  { key: 2, to: '/show/1/season/2', label: 'Season 2', meta: '3 episodes · 2026 · ★ 8.4', state: 'airing' },
  { key: 3, to: '/show/1/season/3', label: 'Season 3', meta: '5 episodes · 2027', state: 'upcoming' },
  { key: 4, to: '/show/1/season/4', label: 'A Very Long Season Title That Keeps Going and Going', meta: '10 episodes · 2028 · ★ 9.1', state: 'upcoming' },
];

const meta = {
  title: 'Shows/HeroMenu',
  component: HeroMenu,
  args: { label: 'Seasons', items: seasons },
  // While a Radix menu is open it hides the rest of the page from assistive technology, and its own trigger and focus guards are
  // still focusable inside that hidden part: axe's aria-hidden-focus then fires on every open Radix menu. Everything else (colour contrast,
  // names, roles) is still checked on the open list.
  parameters: { a11y: { config: { rules: [{ id: 'aria-hidden-focus', enabled: false }] } } },
  // The list opens in a portal over the page: leave it room
  decorators: [(Story) => <div style={{ minHeight: 380, width: 360 }}><Story /></div>],
  // Open it, as a visitor does
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button'));
    await waitFor(() => expect(screen.getByRole('menu')).toBeVisible());
  },
} satisfies Meta<typeof HeroMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Seasons: the current one has a check mark, the airing one a green bar and pill, the announced ones a striped fill and an "Upcoming" pill */
export const Seasons: Story = {
  play: async (context) => {
    await meta.play(context);
    const menu = screen.getByRole('menu');
    const items = within(menu).getAllByRole('menuitem');
    await expect(items[0]).toHaveAttribute('aria-current', 'page');
    await expect(items[1]).toHaveAttribute('data-state', 'airing');
    await expect(items[1]).toHaveTextContent('Airing now');
    await expect(items[2]).toHaveAttribute('data-state', 'upcoming');
    await expect(items[2]).toHaveTextContent('Upcoming');
  },
};

/** The same list as before the state existed: plain items */
export const Plain: Story = { args: { items: seasons.map((item) => ({ ...item, state: undefined })) } };

/** Episodes: a number chip instead of a check mark (the episode page's phone menu) */
export const Episodes: Story = {
  args: {
    label: 'Episodes',
    items: [
      { key: 1, to: '/e/1', badge: 1, label: 'Pilot', active: true },
      { key: 2, to: '/e/2', badge: 2, label: 'The Cellar', meta: 'Airs Dec 20, 2026' },
    ],
  },
};

/** The names follow the language; the layout flips for right to left (the green bar moves to the start edge) */
export const Arabic: Story = {
  globals: { locale: 'ar' },
  // The list is in a portal outside the page: it takes its direction from the site's DirectionProvider (src/i18n/Direction.tsx)
  play: async (context) => {
    await meta.play(context);
    await expect(screen.getByRole('menu')).toHaveAttribute('dir', 'rtl');
  },
};
