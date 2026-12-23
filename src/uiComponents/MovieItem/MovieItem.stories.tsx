import type { Meta, StoryObj } from '@storybook/react-vite';
import type { Show } from '@/types/themoviedbTypes';
import MovieItem from '.';

// A show has dozens of fields; the card reads only these. An empty poster path means no image is requested, so no network.
const SHOW = { id: 1, name: 'The Lighthouse Keepers', original_name: 'The Lighthouse Keepers', poster_path: '', vote_average: 8.4, first_air_date: '2024-03-02', origin_country: ['GB'] } as Show;

const meta = {
  title: 'Shows/MovieItem',
  component: MovieItem,
  args: SHOW,
  decorators: [(Story) => <div style={{ width: 190 }}><Story /></div>],
} satisfies Meta<typeof MovieItem>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const NotRated: Story = { args: { vote_average: 0 } };
export const LongTitle: Story = { args: { name: 'An Exceptionally Long Show Title That Has to Wrap Over Several Lines Without Breaking the Card' } };
