import type { Meta, StoryObj } from '@storybook/react-vite';
import ImageLoader from '.';

// Pictures are inline so the stories need no network
const PICTURE = `data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="300"><rect width="200" height="300" fill="#3a3f52"/><circle cx="100" cy="130" r="50" fill="#5aa9f5"/></svg>')}`;

const meta = {
  title: 'Shows/ImageLoader',
  component: ImageLoader,
  args: { src: PICTURE, alt: 'Poster of The Lighthouse Keepers', aspectRatio: '2/3', eager: true, className: 'w-[200px]' },
} satisfies Meta<typeof ImageLoader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Loaded: Story = {};
/** The picture cannot be read: the fallback is shown instead of a broken image */
export const Broken: Story = {
  args: { src: 'data:image/png;base64,AAAA', fallbackComp: <div className="w-[200px] bg-white/10 p-[12px] text-[14px]" role="img" aria-label="No poster available">No poster</div> },
};
