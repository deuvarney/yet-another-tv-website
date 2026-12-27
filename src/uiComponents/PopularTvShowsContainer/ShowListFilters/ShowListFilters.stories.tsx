import type { CSSProperties } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { Globe, Languages, Tag } from 'lucide-react';
import { ShowListFilterOption } from '.';
import '../styles.scss'; // the toolbar is the size container the compact (icon) form reacts to

const meta = {
  title: 'Home/ShowListFilterOption',
  component: ShowListFilterOption,
  parameters: { layout: 'padded' },
  args: { title: 'Country', icon: Globe, listSet: new Set(['GB', 'KR', 'US']), onApply: fn() },
} satisfies Meta<typeof ShowListFilterOption>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The toolbar's chips, at the width of the toolbar they sit in: text while there is room, icons when there is not */
function Chips({ width, selected }: { width: number; selected?: boolean }) {
    const style: CSSProperties = { width };
    return (
        <div className="tv-series-toolbar" style={style}>
            <div className="show-filters" role="group" aria-label="Filter shows">
                <ShowListFilterOption title="Country" icon={Globe} listSet={new Set(['GB', 'KR', 'US'])} activeItems={selected ? new Set(['GB', 'US']) : undefined} onApply={fn()} />
                <ShowListFilterOption title="Language" icon={Languages} listSet={new Set(['English', 'Korean'])} onApply={fn()} />
                <ShowListFilterOption title="Genres" icon={Tag} listSet={new Set(['Comedy', 'Drama'])} activeItems={selected ? new Set(['Drama']) : undefined} onApply={fn()} />
            </div>
        </div>
    );
}

export const Single: Story = {};
export const SingleActive: Story = { args: { activeItems: new Set(['GB', 'US']) } };
/** Beside the switch on a tablet: smaller padding, still text */
export const Tight: Story = { render: () => <Chips width={1000} /> };
/** Too narrow for text: icons with the same names (title and for screen readers) */
export const Icons: Story = { render: () => <Chips width={760} /> };
/** On a phone, with the count of selected items as a badge on the icon */
export const IconsWithCount: Story = { render: () => <Chips width={360} selected /> };
export const IconsArabic: Story = { globals: { locale: 'ar' }, render: () => <Chips width={360} selected /> };
