import type { Meta, StoryObj } from '@storybook/react-vite';
import EpisodePager from './index';

// Previous / next episode under the episode hero. "Phone" stories are as wide as a 390px screen's content.
const previous = { episode_number: 1, name: 'The Beacon' };
const next = { episode_number: 3, name: 'Low Tide' };

const meta = {
  title: 'Episode/EpisodePager',
  component: EpisodePager,
  args: { showId: 9001, seasonNumber: 1, previous, next, position: 2, total: 10 },
  decorators: [(Story) => <div style={{ width: 760 }}><Story /></div>],
} satisfies Meta<typeof EpisodePager>;

export default meta;
type Story = StoryObj<typeof meta>;

export const MiddleEpisode: Story = {};
/** No previous episode: the Previous column stays empty, so Next keeps its side and width */
export const FirstEpisode: Story = { args: { previous: undefined, position: 1, next: { episode_number: 2, name: 'The Beacon' } } };
export const LastEpisode: Story = { args: { next: undefined, position: 10, previous: { episode_number: 9, name: 'Low Tide' } } };
/** TMDB's untitled episodes are called "Episode N": shown in the site's language */
export const GenericNames: Story = { args: { previous: { episode_number: 1, name: 'Episode 1' }, next: { episode_number: 3, name: 'Episode 3' } } };
const LONG = 'In Which a Very Long Episode Title Is Cut Short With an Ellipsis After Two Lines, Whatever the Width';
export const VeryLongTitles: Story = { args: { previous: { episode_number: 1, name: LONG }, next: { episode_number: 3, name: LONG.replace('In Which', 'And Then') } } };
export const Phone: Story = { decorators: [(Story) => <div style={{ width: 366 }}><Story /></div>] };
export const PhoneVeryLongTitles: Story = { ...VeryLongTitles, decorators: [(Story) => <div style={{ width: 366 }}><Story /></div>] };
export const PhoneFirstEpisode: Story = { ...FirstEpisode, decorators: [(Story) => <div style={{ width: 366 }}><Story /></div>] };
export const SmallPhone: Story = { decorators: [(Story) => <div style={{ width: 336 }}><Story /></div>] };
/** Previous on the right, the chevrons point the other way round. The titles are English (TMDB has no Arabic one): they start at the right edge, with the label */
export const Arabic: Story = { decorators: [(Story) => <div style={{ width: 366 }}><Story /></div>], globals: { locale: 'ar' } };
export const ArabicFirstEpisode: Story = { ...FirstEpisode, decorators: [(Story) => <div style={{ width: 366 }}><Story /></div>], globals: { locale: 'ar' } };
/** English titles that wrap and are cut after two lines, on the Arabic site: right-aligned, the ellipsis still at the end of the English text */
export const ArabicVeryLongTitles: Story = { ...VeryLongTitles, decorators: [(Story) => <div style={{ width: 366 }}><Story /></div>], globals: { locale: 'ar' } };
