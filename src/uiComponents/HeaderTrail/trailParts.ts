import type { MessageKey } from '@/i18n';
import { episodeTitle, seasonTitle } from '@/utils/names';
import type { HeaderPage } from './store';

type Translate = (key: MessageKey, params?: Record<string, string | number>) => string;

export interface TrailPart {
    key: 'show' | 'season' | 'episode';
    label: string;
    /** Where the part goes; the last part (the page you are on) has none and scrolls to the top instead */
    to?: string;
}

/** "Show > Season 2 > Episode 3" for the header, like the hero's trail, with generic names shown in the site's language */
export function trailParts(page: HeaderPage, t: Translate): TrailPart[] {
    const { showId, showName, seasonNumber, seasonName, episodeNumber, episodeName } = page;
    const parts: TrailPart[] = [{ key: 'show', label: showName || t('trail.show'), to: `/show/${showId}` }];
    if (seasonNumber !== undefined) {
        parts.push({ key: 'season', label: seasonTitle(seasonName, seasonNumber, t), to: `/show/${showId}/season/${seasonNumber}` });
    }
    if (seasonNumber !== undefined && episodeNumber !== undefined) {
        parts.push({ key: 'episode', label: episodeTitle(episodeName, episodeNumber, t) });
    }
    // The page you are on is the last part, and does not link to itself
    delete parts[parts.length - 1].to;
    return parts;
}
