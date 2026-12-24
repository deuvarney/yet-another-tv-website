import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import Tag from '.';

const meta = {
  title: 'Shows/Tag',
  component: Tag,
  args: { children: 'Drama' },
} satisfies Meta<typeof Tag>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Closable: Story = { args: { closable: true, onClose: fn() } };
export const LongText: Story = { args: { children: 'Science fiction and fantasy with an unusually long name' }, decorators: [(Story) => <div style={{ width: 200 }}><Story /></div>] };
