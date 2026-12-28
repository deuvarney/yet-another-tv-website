import type { Meta, StoryObj } from '@storybook/react-vite';
import { RecentSearches } from './index';

// The searches made before, offered in the search dropdown while the field is empty
const meta = {
  title: 'Search/RecentSearches',
  component: RecentSearches,
  args: { items: ['harbor', 'the bear', 'moonlit bakery'], onChoose: () => undefined, onRemove: () => undefined, onClear: () => undefined, inputRef: { current: null } },
  decorators: [(Story) => <div style={{ width: 640, padding: 16, position: 'relative', minHeight: 320 }}><Story /></div>],
} satisfies Meta<typeof RecentSearches>;

export default meta;
type Story = StoryObj<typeof meta>;

export const FewEntries: Story = {};
export const OneEntry: Story = { args: { items: ['harbor'] } };
export const Many: Story = { args: { items: Array.from({ length: 10 }, (_, i) => `search number ${i + 1}`) } };
export const VeryLongText: Story = { args: { items: ['a search for a show whose title is much longer than the panel is wide, so it is cut with an ellipsis', 'short'] } };
export const Phone: Story = { decorators: [(Story) => <div style={{ width: 340, padding: 8, position: 'relative', minHeight: 320 }}><Story /></div>] };
export const Arabic: Story = { args: { items: ['harbor', 'المنارة', 'moon'] }, globals: { locale: 'ar' } };
