import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useI18n } from '@/i18n';
import { episodeTitle } from '@/utils/names';

import './styles.scss';

/** What the pager needs to know about a neighbouring episode (a TMDB episode has more) */
export type PagerEpisode = { episode_number?: number; name?: string };

type EpisodePagerProps = {
    showId: number | string;
    seasonNumber: number;
    previous?: PagerEpisode;
    next?: PagerEpisode;
    /** Place of the episode on screen in its season (1-based) and how many episodes the season has: "Episode 3 of 10" */
    position?: number;
    total?: number;
};

/**
 * Previous / next episode, under the episode hero. The two links are always two columns, Previous on the start side and Next on the end side
 * (so Arabic mirrors them), side by side on a phone too. A title's own script sets its direction (`dir="auto"`),
 * so an English title on the Arabic site stays whole and its two-line cut-off keeps the ellipsis at the end of the text. A missing neighbour leaves its column empty so the other link does not move.
 */
export default function EpisodePager({ showId, seasonNumber, previous, next, position, total }: EpisodePagerProps) {
    const { t, formatNumber } = useI18n();
    if (!previous && !next) { return null; }

    const to = (episode: PagerEpisode) => `/show/${showId}/season/${seasonNumber}/episode/${episode.episode_number}`;
    // "3. Title", with generic TMDB names ("Episode 3") in the site's language
    const item = (episode: PagerEpisode) => t('episode.pagerItem', { number: formatNumber(episode.episode_number ?? 0, { useGrouping: false }), name: episodeTitle(episode.name, episode.episode_number, t) });

    return (
        <nav className="episode-pager" aria-label={t('season.episodes')}>
            {previous ? (
                <Link className="episode-pager-link episode-pager-prev" to={to(previous)}>
                    <ChevronLeft aria-hidden="true" className="rtl:-scale-x-100" />
                    <small>{t('episode.pagerPrevious')}</small>
                    <strong dir="auto">{item(previous)}</strong>
                </Link>
            ) : <span className="episode-pager-gap" />}
            {next ? (
                <Link className="episode-pager-link episode-pager-next" to={to(next)}>
                    <small>{t('episode.pagerNext')}</small>
                    <ChevronRight aria-hidden="true" className="rtl:-scale-x-100" />
                    <strong dir="auto">{item(next)}</strong>
                </Link>
            ) : <span className="episode-pager-gap" />}
            {!!position && !!total && total > 1 && (
                <p className="episode-pager-position">{t('episode.pagerPosition', { current: formatNumber(position), total: formatNumber(total) })}</p>
            )}
        </nav>
    );
}
