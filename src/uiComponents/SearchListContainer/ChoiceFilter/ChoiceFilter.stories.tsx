import { useState, type CSSProperties } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { ArrowUpDown, CalendarDays, Languages, Star, Tag, X } from 'lucide-react';
import ChoiceFilter from '.';
import { ShowListFilterOption } from '../../PopularTvShowsContainer/ShowListFilters';
import { useI18n } from '@/i18n';
import { DEFAULT_MIN_RATING, DEFAULT_SORT, ratingChoices, sortChoices } from '@/utils/searchChoices';
import '../styles.scss'; // the filter bar is the size container the compact (icon) form reacts to

const meta = {
  title: 'Search/ChoiceFilter',
  component: ChoiceFilter,
  parameters: {
    layout: 'padded',
    // An open panel is portalled to the end of <body>, outside the page's landmarks: axe's `region` rule flags that for any menu (the same as in the browser tests)
    a11y: { config: { rules: [{ id: 'region', enabled: false }] } },
  },
  args: { title: 'Rating', icon: Star, options: [], value: '0', defaultValue: '0', onChange: fn() },
} satisfies Meta<typeof ChoiceFilter>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Rating or Sort with its own state, so a story can be clicked through */
function Filter(props: { kind: 'rating' | 'sort'; initial?: string }) {
  const { t } = useI18n();
  const rating = props.kind === 'rating';
  const [value, setValue] = useState(props.initial ?? (rating ? String(DEFAULT_MIN_RATING) : DEFAULT_SORT));
  return rating
    ? <ChoiceFilter title={t('searchResults.rating')} icon={Star} options={ratingChoices(t)} value={value} defaultValue={String(DEFAULT_MIN_RATING)} onChange={setValue} />
    : <ChoiceFilter title={t('searchResults.sort')} icon={ArrowUpDown} options={sortChoices(t)} value={value} defaultValue={DEFAULT_SORT} onChange={setValue} />;
}

/** The whole bar, at the width of the page it sits in: text while there is room, one row of icons (with the choices as badges) on a phone */
function Bar({ width, lit }: { width: number; lit?: boolean }) {
  const { t } = useI18n();
  const style: CSSProperties = { width };
  const none = new Set<string>();
  return (
    <div className="search-filters-bar" style={style}>
      <div className="search-filters" role="group" aria-label="Filter results">
        <ShowListFilterOption title="Genres" icon={Tag} listSet={new Set(['Comedy', 'Drama'])} activeItems={none} onApply={fn()} />
        <ShowListFilterOption title="Decade" icon={CalendarDays} listSet={new Set(['2020s'])} activeItems={none} onApply={fn()} />
        <ShowListFilterOption title="Language" icon={Languages} listSet={new Set(['English'])} activeItems={none} onApply={fn()} />
        <Filter kind="rating" initial={lit ? '7' : undefined} />
        <Filter kind="sort" initial={lit ? 'newest' : undefined} />
        {lit && <button type="button" className="search-filters-clear"><X aria-hidden="true" /><span className="search-filters-clear-text">{t('common.clear')}</span></button>}
      </div>
    </div>
  );
}

/** The default choice: not lit, the button names the filter and its choice */
export const Rating: Story = { render: () => <Filter kind="rating" /> };
/** Not the default: lit */
export const RatingChosen: Story = { render: () => <Filter kind="rating" initial="7" /> };
export const Sort: Story = { render: () => <Filter kind="sort" /> };
export const SortChosen: Story = { render: () => <Filter kind="sort" initial="newest" /> };

const openPanel = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  await userEvent.click(within(canvasElement).getByRole('button'));
  await waitFor(() => expect(within(document.body).getByRole('menu')).toBeVisible());
};
/** The panel: one choice at a time, the current one marked */
export const RatingOpen: Story = { render: () => <Filter kind="rating" initial="7" />, play: openPanel };
export const SortOpen: Story = { render: () => <Filter kind="sort" />, play: openPanel };
export const RatingOpenArabic: Story = { globals: { locale: 'ar' }, render: () => <Filter kind="rating" initial="7" />, play: openPanel };
export const SortOpenArabic: Story = { globals: { locale: 'ar' }, render: () => <Filter kind="sort" initial="rating" />, play: openPanel };

/** Room for text: the other chips are icons already, Rating and Sort say what they are set to */
export const BarTablet: Story = { render: () => <Bar width={760} /> };
/** A phone: the whole bar in one row of 44px buttons; nothing is chosen, so no badges and no Clear */
export const BarPhone: Story = { render: () => <Bar width={360} /> };
/** Rating and Sort set: their choices are badges on the icons, and Clear is there: still one row */
export const BarPhoneChosen: Story = { render: () => <Bar width={360} lit /> };
export const BarPhoneChosenArabic: Story = { globals: { locale: 'ar' }, render: () => <Bar width={360} lit /> };
