import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, waitFor } from 'storybook/test';
import type { Show } from '@/types/themoviedbTypes';
import MovieItem from '../../MovieItem';
import BackdropMosaic from '.';

// Pictures that need no network: each "path" is a small inline SVG (a gradient with a shape), and the story gives the mosaic an image base
// that turns it into a data: address. In the app the paths are TMDB backdrop paths.
const HUES = [210, 340, 28, 150, 270, 190, 50, 310, 120, 0, 240, 85, 165, 295, 15, 225, 60, 330, 100, 255];
const picture = (hue: number, index: number) => encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="780" height="439" viewBox="0 0 780 439"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue} 70% 55%)"/><stop offset="1" stop-color="hsl(${(hue + 60) % 360} 70% 25%)"/></linearGradient></defs><rect width="780" height="439" fill="url(#g)"/><circle cx="${120 + (index * 97) % 540}" cy="${90 + (index * 53) % 240}" r="${60 + (index * 17) % 70}" fill="rgba(255,255,255,0.28)"/></svg>`,
);
const PATHS = HUES.map((hue, index) => picture(hue, index));
const IMAGE_BASE = 'data:image/svg+xml;charset=utf-8,';

const SHOWS = Array.from({ length: 36 }, (_, index) => ({ id: index + 1, name: `Show number ${index + 1}`, original_name: `Show number ${index + 1}`, poster_path: '', vote_average: 6 + (index % 4), first_air_date: '2024-03-02', origin_country: ['GB'] }) as Show);

const meta = {
  title: 'Shows/BackdropMosaic',
  component: BackdropMosaic,
  parameters: { layout: 'fullscreen' },
  args: { backdropPaths: PATHS, imageBase: IMAGE_BASE },
  // The mosaic is fixed to the window and sits behind the page: here a page of cards to scroll over it, like the home list
  decorators: [(Story) => (
    <div style={{ position: 'relative', isolation: 'isolate', minHeight: '100svh' }}>
      <Story />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 16, padding: 24 }}>
        {SHOWS.map((show) => <MovieItem key={show.id} {...show} />)}
      </div>
    </div>
  )],
} satisfies Meta<typeof BackdropMosaic>;

export default meta;
type Story = StoryObj<typeof meta>;

const picturesDrawn = (canvasElement: HTMLElement) => canvasElement.querySelectorAll('.BackdropMosaic canvas').length;

/** Calm (the default in this Storybook): the pictures are in place and stay put. Switch "Motion" in the toolbar to "Animated" to see them move. */
export const Default: Story = {
  play: async ({ canvasElement }) => { await waitFor(() => expect(picturesDrawn(canvasElement)).toBeGreaterThanOrEqual(6)); },
};

/**
 * The real thing: each tile fades to another picture every few seconds, and the pictures drift past more slowly than the cards while
 * you scroll this story. Needs a window that can scroll: open it on its own (the "open in new tab" button above the story).
 */
export const Animated: Story = {
  globals: { calm: 'off' },
  play: async ({ canvasElement }) => { await waitFor(() => expect(picturesDrawn(canvasElement)).toBeGreaterThanOrEqual(6)); },
};

/** Few pictures: tiles reuse them rather than stay empty */
export const FewPictures: Story = { args: { backdropPaths: PATHS.slice(0, 3) } };
