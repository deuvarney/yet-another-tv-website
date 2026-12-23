import type { Meta, StoryObj } from '@storybook/react-vite';
import ShowRating from '.';

const meta = {
  title: 'Shows/ShowRating',
  component: ShowRating,
  args: { rating: 8.4 },
} satisfies Meta<typeof ShowRating>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Rated: Story = {};
export const Low: Story = { args: { rating: 3.1 } };
/** TMDB reports 0 for shows nobody has rated yet */
export const NotRated: Story = { args: { rating: 0 } };
