import type { Meta, StoryObj } from '@storybook/react-vite';
import { WatchlistCards } from './WatchlistCards';

// The shows on the watchlist as cards. Dates are far ahead, so the countdown reads the same whenever the story is run.
const meta = {
  title: 'Calendar/WatchlistCards',
  component: WatchlistCards,
  args: {
    shows: [{ id: 1, name: 'The Lighthouse Keepers' }, { id: 2, name: 'Moonlit Bakery' }, { id: 3, name: 'Silent Harbor' }],
    infos: { 1: { next: { seasonNumber: 2, episodeNumber: 3, airDate: '2099-12-20' } }, 2: {}, 3: undefined },
    onRemove: () => undefined,
  },
  decorators: [(Story) => <div style={{ width: 820, padding: 16 }}><Story /></div>],
} satisfies Meta<typeof WatchlistCards>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
/** Offline, or before the answers arrive: only what was saved on the list */
export const NamesOnly: Story = { args: { infos: {} } };
/** The demo's example list: it cannot be changed, so there are no Remove buttons */
export const ReadOnly: Story = { args: { onRemove: undefined } };
export const OneShow: Story = { args: { shows: [{ id: 1, name: 'The Lighthouse Keepers' }] } };
export const VeryLongName: Story = { args: { shows: [{ id: 1, name: 'A show with a name that is much longer than the card is wide, so it has to wrap onto several lines without breaking the card' }] } };
export const Phone: Story = { decorators: [(Story) => <div style={{ width: 340, padding: 8 }}><Story /></div>] };
export const Arabic: Story = { globals: { locale: 'ar' } };
