import type { Meta, StoryObj } from '@storybook/react-vite';
import { ShortcutsDialog } from './index';

// The list of keyboard shortcuts, in the app's dialog design (the same as Settings)
const meta = {
  title: 'Shortcuts/ShortcutsDialog',
  component: ShortcutsDialog,
  args: { open: true, onOpenChange: () => undefined, enabled: true },
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof ShortcutsDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
/** Switched off in Settings: the list is still readable, with a note saying so */
export const TurnedOff: Story = { args: { enabled: false } };
export const Arabic: Story = { globals: { locale: 'ar' } };
export const German: Story = { globals: { locale: 'de' } };
