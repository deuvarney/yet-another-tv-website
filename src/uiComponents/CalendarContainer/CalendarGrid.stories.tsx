import type { Meta, StoryObj } from '@storybook/react-vite';
import type { UpcomingEpisode } from '@/utils/calendar';
import { CalendarGrid } from './CalendarGrid';

const episode = (showId: number, showName: string, airDate: string, extra: Partial<UpcomingEpisode> = {}): UpcomingEpisode => ({
  showId, showName, seasonNumber: 2, episodeNumber: 3, episodeName: 'The Cellar', airDate, ...extra,
});

// The upcoming episodes on a calendar. Today in these stories is Tue 2026-12-15; the grid follows the width it has (a phone shows posters only).
const meta = {
  title: 'Calendar/CalendarGrid',
  component: CalendarGrid,
  args: { today: '2026-12-15', episodes: [episode(1, 'The Lighthouse Keepers', '2026-12-20'), episode(2, 'Moonlit Bakery', '2026-12-20', { episodeNumber: 1 }), episode(3, 'Silent Harbor', '2026-12-24')] },
  decorators: [(Story) => <div style={{ width: 880, padding: 16 }}><Story /></div>],
} satisfies Meta<typeof CalendarGrid>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Empty: Story = { args: { episodes: [] } };
export const BusyDay: Story = { args: { episodes: [1, 2, 3, 4].map((id) => episode(id, `Show number ${id}`, '2026-12-17')) } };
export const LongNames: Story = { args: { episodes: [episode(1, 'A show whose name is far longer than a day of the calendar is wide', '2026-12-18', { episodeName: 'An equally long title for one episode of it' })] } };
export const YearEnd: Story = { args: { today: '2026-12-30', episodes: [episode(1, 'The Lighthouse Keepers', '2027-01-02')] } };
export const Phone: Story = { decorators: [(Story) => <div style={{ width: 360, padding: 8 }}><Story /></div>] };
export const Arabic: Story = { globals: { locale: 'ar' } };
export const German: Story = { globals: { locale: 'de' } };
