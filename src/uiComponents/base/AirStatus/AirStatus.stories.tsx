import type { Meta, StoryObj } from '@storybook/react-vite';
import { EpisodeAirDate, SeasonBadge } from '.';

const meta = {
  title: 'Shows/AirStatus',
  component: SeasonBadge,
  args: { state: 'airing' },
} satisfies Meta<typeof SeasonBadge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Airing: Story = {};
export const Upcoming: Story = { args: { state: 'upcoming' } };
/** The sidebar line for an episode that has not aired yet */
export const EpisodeDate: Story = { render: () => <EpisodeAirDate date="2099-01-15" /> };
export const EpisodeDateWithCountdown: Story = { render: () => <EpisodeAirDate date="2099-01-15" withCountdown /> };
