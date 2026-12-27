/**
 * What the app header knows about the page you are on, for the show, season and episode pages: who they are (so the header can
 * name them) and whether the page's own heading has scrolled out of sight. A page registers itself with `useHeaderPage`; the
 * header reads it with `useSyncExternalStore`. Kept outside React and Redux on purpose: it changes with every scroll past the
 * heading, and nothing but the header cares.
 */

/** Raw TMDB names: the header translates generic ones ("Season 2") itself, like the heading and the hero's trail do */
export interface HeaderPage {
    showId: number | string;
    showName?: string;
    /** Set on season and episode pages */
    seasonNumber?: number;
    seasonName?: string;
    /** Set on episode pages */
    episodeNumber?: number;
    episodeName?: string;
}

export interface HeaderPageState {
    page: HeaderPage | null;
    /** The page's heading has scrolled out of view above the header */
    headingGone: boolean;
}

const EMPTY: HeaderPageState = { page: null, headingGone: false };

let state: HeaderPageState = EMPTY;
let owner: symbol | null = null;
const listeners = new Set<() => void>();

function set(next: HeaderPageState) {
    state = next;
    listeners.forEach((listener) => listener());
}

export function subscribeHeaderPage(listener: () => void) {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
}

export function getHeaderPageState(): HeaderPageState {
    return state;
}

/** Pages of one show and season (the episodes of a season) share one scroll position, so a switch between them keeps the header as it is */
function samePlace(a: HeaderPage | null, b: HeaderPage) {
    return !!a && String(a.showId) === String(b.showId) && a.seasonNumber === b.seasonNumber;
}

/**
 * A page takes the header. Returns the function that updates whether its heading is gone, and the one that lets go (only if
 * still the owner). Letting go waits a moment, so a page that is replaced by another straight away (the next episode) does not
 * make the header blink.
 */
export function claimHeaderPage(page: HeaderPage) {
    const token = Symbol('header-page');
    owner = token;
    set({ page, headingGone: samePlace(state.page, page) && state.headingGone });
    return {
        setHeadingGone(headingGone: boolean) {
            if (owner === token && state.headingGone !== headingGone) { set({ ...state, headingGone }); }
        },
        release() {
            queueMicrotask(() => {
                if (owner === token) { owner = null; set(EMPTY); }
            });
        },
    };
}
