import type { Meta, StoryObj } from '@storybook/react-vite';
import type { Episode, Season } from '@/types/themoviedbTypes';
import RecentEpisodesTabs from '.';

// The block reads only these fields. An empty still path means no image is requested, so no network.
const PREVIOUS = { id: 1, name: 'The Cellar Door', overview: 'The sisters find out what the key was for.', episode_number: 2, season_number: 2, still_path: '', air_date: '2026-12-06', runtime: 48, vote_average: 8.1 } as Episode;
const NEXT = { id: 2, name: 'Low Tide', overview: 'A storm cuts the lighthouse off from the coast.', episode_number: 3, season_number: 2, still_path: '', air_date: '2099-01-15', runtime: 52 } as Episode;
const SEASON = { name: 'Season 2', season_number: 2 } as Season;

const meta = {
  title: 'Shows/RecentEpisodesTabs',
  component: RecentEpisodesTabs,
  args: { showId: 9001, lastAired: PREVIOUS, lastToAirSeason: SEASON, nextToAir: NEXT, nextToAirSeason: SEASON },
  decorators: [(Story) => <div style={{ width: 720 }}><Story /></div>],
} satisfies Meta<typeof RecentEpisodesTabs>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Next and Previous episode; the whole block is one link, with an "Episode details" cue and a hover and focus treatment */
export const NextAndPrevious: Story = {};
export const OnlyPrevious: Story = { args: { nextToAir: undefined, nextToAirSeason: undefined } };
/** Right to left: the arrow points the other way */
export const Arabic: Story = { globals: { locale: 'ar' } };
