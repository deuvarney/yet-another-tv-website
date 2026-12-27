import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { HeaderTrail } from './HeaderTrail';

// The page name that takes the search bar's place in the app header once a page's own title has scrolled away
const show = { key: 'show', label: 'The Lighthouse Keepers', to: '/show/9001' } as const;
const season = { key: 'season', label: 'Season 2', to: '/show/9001/season/2' } as const;
const episode = { key: 'episode', label: 'The Beacon' } as const;

const meta = {
  title: 'Layout/HeaderTrail',
  component: HeaderTrail,
  args: { onSearch: fn(), parts: [{ key: 'show', label: 'The Lighthouse Keepers' }] },
  // About as wide as the search bar it replaces on a desktop
  decorators: [(Story) => <div style={{ width: 640 }}><Story /></div>],
} satisfies Meta<typeof HeaderTrail>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ShowPage: Story = {};
export const SeasonPage: Story = { args: { parts: [show, { ...season, to: undefined }] } };
export const EpisodePage: Story = { args: { parts: [show, season, episode] } };
/** The search bar has the slot (it is focused): the trail fades out but a keyboard can still reach it */
export const Faded: Story = { args: { faded: true, parts: [show, season, episode] } };
export const LongNamesOnAPhone: Story = {
  args: { parts: [{ ...show, label: 'The Extraordinarily Long Chronicles of the Lighthouse Keepers of the Northern Sea' }, season, { ...episode, label: 'In Which a Very Long Episode Title Is Cut Short With an Ellipsis' }] },
  decorators: [(Story) => <div style={{ width: 358 }}><Story /></div>],
};
export const Arabic: Story = { args: { parts: [show, season, episode] }, globals: { locale: 'ar' } };
