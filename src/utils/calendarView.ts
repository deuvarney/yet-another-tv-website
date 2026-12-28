import { createLocalStore } from './localStore';

export type CalendarView = 'list' | 'grid';

/** How the upcoming episodes are shown (a list by day, or a calendar grid): a setting kept on this device */
const store = createLocalStore<CalendarView>('calendarView', (parsed) => (parsed === 'grid' ? 'grid' : 'list'), 'list');

export const useCalendarView = () => ({ view: store.use(), setView: store.set });
