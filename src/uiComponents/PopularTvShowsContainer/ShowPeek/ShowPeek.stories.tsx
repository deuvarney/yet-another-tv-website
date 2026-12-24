import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import type { Show } from '@/types/themoviedbTypes';
import MovieItem from '../../MovieItem';
import { ShowPeek } from '.';

// The picture needs no network: the "path" is a small inline SVG, and the story gives the panel an image base that turns it into a data: address.
const BACKDROP = encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="780" height="439" viewBox="0 0 780 439"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(215 70% 55%)"/><stop offset="1" stop-color="hsl(275 70% 22%)"/></linearGradient></defs><rect width="780" height="439" fill="url(#g)"/><circle cx="560" cy="130" r="90" fill="rgba(255,255,255,0.25)"/></svg>',
);
const IMAGE_BASE = 'data:image/svg+xml;charset=utf-8,';

const SHOW = {
  id: 1,
  name: 'The Long Night Shift',
  original_name: 'The Long Night Shift',
  poster_path: '',
  backdrop_path: BACKDROP,
  vote_average: 8.4,
  first_air_date: '2024-03-02',
  origin_country: ['GB'],
  genre_ids: [18, 9648, 10765],
  overview: 'When the last train of the evening stops short of the station, the night crew of a small-town depot finds a stranger asleep in the cab, and a ledger that lists every one of them.',
} as Show;

// A poster is 160 x 240 and the panel opens over it and the two columns beside it, as it does in the list
const CARD = { left: 0, top: 0, width: 160, height: 240 };
const PANEL = { left: 0, top: 0, width: 520, height: 300 };

const meta = {
  title: 'Shows/ShowPeek',
  component: ShowPeek,
  parameters: { layout: 'centered' },
  args: { peek: { show: SHOW, panel: PANEL, card: CARD }, onClose: () => {}, imageBase: IMAGE_BASE },
  // What the panel sits over: the list's own relatively positioned grid, here with the poster it grows out of
  decorators: [(Story) => (
    <div style={{ position: 'relative', width: 520, height: 300 }}>
      <div style={{ width: CARD.width }}><MovieItem {...SHOW} /></div>
      <Story />
    </div>
  )],
} satisfies Meta<typeof ShowPeek>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Open (Calm, the default in this Storybook, shows it straight away) */
export const Default: Story = {
  play: async ({ canvasElement }) => {
    const panel = within(canvasElement).getByTestId('show-peek');
    await expect(panel).toHaveTextContent('The Long Night Shift');
    await expect(panel).toHaveTextContent('2024');
  },
};

/** Switch "Motion" in the toolbar to "Animated": the poster opens into the panel, as it does a moment after the pointer rests on it */
export const Animated: Story = { globals: { calm: 'off' } };

/** The genre names follow the language; the layout flips for right-to-left */
export const Arabic: Story = { globals: { locale: 'ar' } };
