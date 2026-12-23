import type { Meta, StoryObj } from '@storybook/react-vite';
import { Input } from './input';

const meta = {
  title: 'Components/Input',
  component: Input,
  args: { 'aria-label': 'TMDB API key', placeholder: 'Paste your TMDB API key' },
  decorators: [(Story) => <div style={{ width: 320 }}><Story /></div>],
} satisfies Meta<typeof Input>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};
export const Filled: Story = { args: { defaultValue: '0123456789abcdef0123456789abcdef' } };
export const Disabled: Story = { args: { disabled: true } };
/** The field keeps its width and scrolls long text */
export const LongText: Story = { args: { defaultValue: 'a very long value that does not fit in the field and has to scroll instead of growing the layout' } };
