import type { Meta, StoryObj } from '@storybook/react-vite';
import { HeroSkeleton, PanelSkeleton, SidebarSkeleton, SkeletonLine } from '.';

/** What a page shows while its data loads. They keep the page's height, so nothing jumps when the content arrives. */
const meta = {
  title: 'Loading/Skeletons',
  component: SkeletonLine,
  parameters: { layout: 'padded' },
} satisfies Meta<typeof SkeletonLine>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Line: Story = { args: { width: '60%' } };
export const Hero: Story = { render: () => <HeroSkeleton /> };
export const HeroWithPoster: Story = { render: () => <HeroSkeleton withPoster /> };
export const Panel: Story = { render: () => <PanelSkeleton lines={3} /> };
export const TallPanel: Story = { render: () => <PanelSkeleton tall /> };
export const Sidebar: Story = { render: () => <SidebarSkeleton rows={6} /> };
