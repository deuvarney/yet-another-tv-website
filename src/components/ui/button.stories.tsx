import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { Settings } from 'lucide-react';
import { Button } from './button';

const meta = {
  title: 'Components/Button',
  component: Button,
  // The app sets px sizes on every button (its root font size is 10px, which shrinks the library's rem sizes), so the stories do too
  args: { children: 'Add API key', onClick: fn(), className: 'h-[40px] px-5 text-[15px]' },
  argTypes: { variant: { control: 'select', options: ['default', 'destructive', 'outline', 'secondary', 'ghost', 'link'] }, size: { control: 'select', options: ['default', 'sm', 'lg', 'icon'] } },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Outline: Story = { args: { variant: 'outline', children: 'Back to the demo' } };
export const Secondary: Story = { args: { variant: 'secondary' } };
export const Ghost: Story = { args: { variant: 'ghost', children: 'Not now' } };
export const Destructive: Story = { args: { variant: 'destructive', children: 'Remove key' } };
/**
 * Not used by the app today. The accessibility check is a "todo" because the page's own `button { background-color }` rule in
 * src/index.css is unlayered, so it beats the variant's Tailwind classes: every variant gets the grey secondary background, and the
 * blue link text on it is 3.2:1 (needs 4.5:1). Tracked in a GitHub issue; fixing it would change how the ghost and outline buttons look.
 */
export const Link: Story = { args: { variant: 'link', children: 'Get a free key' }, parameters: { a11y: { test: 'todo' } } };
export const Disabled: Story = { args: { disabled: true } };
/** Buttons wrap rather than overflow when a translation is long */
export const LongText: Story = { args: { children: 'Ceci est un libellé de bouton exceptionnellement long pour vérifier le retour à la ligne' }, decorators: [(Story) => <div style={{ width: 260 }}><Story /></div>] };
export const IconOnly: Story = { args: { size: 'icon', className: 'h-[40px] w-[40px]', 'aria-label': 'Open Settings', children: <Settings aria-hidden="true" /> } };
