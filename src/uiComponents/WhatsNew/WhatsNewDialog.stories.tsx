import type { Meta, StoryObj } from '@storybook/react-vite';
import { CHANGELOG } from '@/utils/changelog';
import { WhatsNewDialog } from './index';

// The highlights of a version, in the app's dialog design (the same as Settings and the shortcuts)
const meta = {
  title: 'WhatsNew/WhatsNewDialog',
  component: WhatsNewDialog,
  args: { open: true, onOpenChange: () => undefined, entry: CHANGELOG[0] },
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof WhatsNewDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Arabic: Story = { globals: { locale: 'ar' } };
export const German: Story = { globals: { locale: 'de' } };
