import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { PeopleCarousel } from '.';

const names = ['Cleo Ventura', 'Dara Okafor', 'Ada Lindqvist', 'Ben Hartley', 'Mina Castellanos', 'Tomas Reyes', 'Ingrid Solheim', 'Kofi Mensah', 'Yuki Tanabe', 'Priya Raman', 'Lars Nygaard', 'Amara Diallo', 'Hugo Marchetti', 'Sana Qureshi', 'Oskar Weiss', 'Lena Petrova'];
const people = names.map((name, index) => ({ id: index + 1, name, profile_path: null, character: `Character ${index + 1}`, episodeCount: index + 2 }));

const meta = {
  title: 'Shows/PeopleCarousel',
  component: PeopleCarousel,
  parameters: { layout: 'padded' },
  args: { title: 'Cast', peopleList: people, showCharacter: true, showEpisodes: true },
  decorators: [(Story) => <div style={{ width: 520, margin: '0 auto' }}><Story /></div>],
} satisfies Meta<typeof PeopleCarousel>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Index of the first person who is at least partly in view */
function firstVisible(canvasElement: HTMLElement) {
  const viewport = canvasElement.querySelector('[aria-roledescription] .overflow-hidden')!.getBoundingClientRect();
  const slides = [...canvasElement.querySelectorAll('[role="group"]')];
  return slides.findIndex((slide) => { const box = slide.getBoundingClientRect(); return box.right > viewport.left + 1 && box.left < viewport.right - 1; });
}

/** More people than fit: the arrows and the arrow keys move a page at a time, and never skip anyone */
export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const next = canvas.getByRole('button', { name: /next/i });
    const previous = canvas.getByRole('button', { name: /previous/i });
    await expect(previous).toBeDisabled();
    await expect(firstVisible(canvasElement)).toBe(0);

    await userEvent.click(next);
    await waitFor(() => expect(firstVisible(canvasElement)).toBeGreaterThan(1));
    const afterNext = firstVisible(canvasElement);
    await userEvent.click(previous);
    await waitFor(() => expect(firstVisible(canvasElement)).toBe(0));

    // The arrow key that means "forward" does the same as the Next button
    next.focus();
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(firstVisible(canvasElement)).toBe(afterNext));
  },
};

/** Arabic reads right to left: the first person is on the right, and "forward" is the left arrow and the arrow button on the left */
export const Arabic: Story = {
  globals: { locale: 'ar' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const next = canvas.getAllByRole('button').find((button) => button.className.includes('people-nav-next'))!;
    await expect(firstVisible(canvasElement)).toBe(0);

    await userEvent.click(next);
    await waitFor(() => expect(firstVisible(canvasElement)).toBeGreaterThan(1));
    const afterNext = firstVisible(canvasElement);

    next.focus();
    await userEvent.keyboard('{ArrowRight}'); // back, in a right-to-left language
    await waitFor(() => expect(firstVisible(canvasElement)).toBe(0));
    await userEvent.keyboard('{ArrowLeft}'); // forward
    await waitFor(() => expect(firstVisible(canvasElement)).toBe(afterNext));
  },
};

export const FewPeople: Story = { args: { peopleList: people.slice(0, 2) } };

const crew = [
  { id: 101, name: 'Ada Lindqvist', profile_path: null, job: 'Creator', episodeCount: 7 },
  { id: 102, name: 'Ben Hartley', profile_path: null, job: 'Director', episodeCount: 4 },
  { id: 103, name: 'Mina Castellanos', profile_path: null, job: 'Original Music Composer', episodeCount: 7 },
  { id: 104, name: 'Tomas Reyes', profile_path: null, job: 'Director of Photography', episodeCount: 5 },
];

/** TMDB names every job in English; the site shows the ones it lists in the visitor's language (here German) */
export const CrewInGerman: Story = {
  args: { title: 'Crew', peopleList: crew, showCharacter: false, showJob: true },
  globals: { locale: 'de' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('Schöpfer')).toBeInTheDocument();
    await expect(canvas.getByText('Regie')).toBeInTheDocument();
    await expect(canvas.getByText('Originalmusik')).toBeInTheDocument();
    await expect(canvas.queryByText('Director')).toBeNull();
  },
};
