import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { ShowTypeSwitch } from '.';
import '../styles.scss'; // the toolbar is the size container the phone layout reacts to

/** Keeps its own selection, so the stories can be clicked */
function Interactive({ width, startsOnTrending }: { width: number; startsOnTrending: boolean }) {
    const [trending, setTrending] = useState(startsOnTrending);
    return (
        <div className="tv-series-toolbar" style={{ width }}>
            <div style={{ display: 'flex', justifyContent: 'center', padding: 8 }}>
                <ShowTypeSwitch isPopularSelected={!trending} isTrendingSelected={trending} onPopularClicked={() => setTrending(false)} onTrendingClicked={() => setTrending(true)} />
            </div>
        </div>
    );
}

const meta = {
  title: 'Home/ShowTypeSwitch',
  component: ShowTypeSwitch,
  parameters: { layout: 'padded' },
} satisfies Meta<typeof ShowTypeSwitch>;

export default meta;
type Story = StoryObj<typeof meta>;

const noop = () => undefined;
const args = { isPopularSelected: false, isTrendingSelected: true, onPopularClicked: noop, onTrendingClicked: noop };

/** Wide: both options show icon and text; the thumb is half the switch */
export const Wide: Story = { args, render: () => <Interactive width={700} startsOnTrending /> };
/** A phone: only the selected option shows its text, the other is an icon (it still has its name). Click the icon to swap. */
export const PhoneTrending: Story = { args, render: () => <Interactive width={360} startsOnTrending /> };
export const PhonePopular: Story = { args, render: () => <Interactive width={360} startsOnTrending={false} /> };
/** Right to left: the thumb and the label open the other way. Use the Language switch in the toolbar for the other languages. */
export const PhoneArabic: Story = { args, globals: { locale: 'ar' }, render: () => <Interactive width={360} startsOnTrending /> };
/** A long label (German "Beliebt" / French "Tendances" are the long ones in the site's languages) in the narrowest common phone width */
export const PhoneFrench: Story = { args, globals: { locale: 'fr' }, render: () => <Interactive width={320} startsOnTrending /> };
