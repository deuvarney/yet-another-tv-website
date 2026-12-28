import type { Meta, StoryObj } from '@storybook/react-vite';
import { LoadFailedNotice } from './index';

// Said in the page's own area when what it needs could not be loaded. Online it offers a retry; offline it says the page was not saved.
const meta = {
  title: 'Feedback/LoadFailedNotice',
  component: LoadFailedNotice,
  args: { onRetry: () => undefined },
  decorators: [(Story) => <div style={{ width: 640, padding: 16 }}><Story /></div>],
} satisfies Meta<typeof LoadFailedNotice>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Page: Story = {};
export const List: Story = { args: { variant: 'list' } };
export const Search: Story = { args: { variant: 'search' } };
export const Phone: Story = { decorators: [(Story) => <div style={{ width: 340 }}><Story /></div>] };
export const Arabic: Story = { globals: { locale: 'ar' } };
