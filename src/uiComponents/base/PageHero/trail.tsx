import { Link } from 'react-router-dom';
import { ArrowLeft, Check, ChevronDown, ChevronRight } from 'lucide-react';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuPortal } from '@radix-ui/react-dropdown-menu';
import type { Season } from '@/types/themoviedbTypes';
import { useI18n } from '@/i18n';
import { seasonTitle } from '@/utils/names';
import { seasonMeta, seasonState, type SeasonState } from '@/utils/seasons';
import { SeasonBadge } from '../AirStatus';

interface HeroTrailProps {
    showId: number | string;
    showName?: string;
    /** Shown after the show name when set (episode pages). On a season page the season is the title, so leave it out. */
    seasonNumber?: number;
    seasonName?: string;
    /** Season page: a "back to the show" arrow instead of a full trail */
    backOnly?: boolean;
    children?: React.ReactNode;
}

/** The line above a page title: where you are (Show > Season), as links. Optional children sit at the end of the row. */
export function HeroTrail(props: HeroTrailProps) {
    const { showId, showName, seasonNumber, seasonName, backOnly, children } = props;
    const { t } = useI18n();
    const show = showName ?? t('trail.show');
    return (
        <nav className="page-hero-eyebrow" aria-label={t('trail.label')}>
            {backOnly
                ? <Link className="page-hero-eyebrow-back" to={`/show/${showId}`}><ArrowLeft aria-hidden="true" className="rtl:-scale-x-100" />{show}</Link>
                : <Link to={`/show/${showId}`}>{show}</Link>}
            {seasonNumber !== undefined && !backOnly && (
                <>
                    <ChevronRight className="page-hero-eyebrow-sep rtl:-scale-x-100" aria-hidden="true" />
                    <Link to={`/show/${showId}/season/${seasonNumber}`}>{seasonTitle(seasonName, seasonNumber, t)}</Link>
                </>
            )}
            {children}
        </nav>
    );
}

export interface HeroMenuItem {
    key: string | number;
    to: string;
    label: string;
    /** A small number/text chip before the label (e.g. the episode number) */
    badge?: string | number;
    /** A smaller second line (e.g. "10 episodes · 2021") */
    meta?: string;
    active?: boolean;
    /** Seasons: airing now / upcoming. Shows the same pill as the sidebar and styles the item (data-state) */
    state?: SeasonState;
}

interface HeroMenuProps {
    label: string;
    items: HeroMenuItem[];
    /** Pushes the button to the end of its row (used beside the trail) */
    alignEnd?: boolean;
}

/**
 * A pill button that opens a list of links (seasons, episodes). The list is rendered in a portal, so it is never clipped by
 * the hero card, and it scrolls when long (the current item is scrolled into view, and shadows hint at more above/below).
 */
export function HeroMenu(props: HeroMenuProps) {
    const { label, items, alignEnd } = props;
    // A leading column (number chip / check mark) only when something uses it, so plain lists aren't indented
    const hasLead = items.some((item) => item.badge !== undefined || item.active);
    return (
        <DropdownMenu>
            <DropdownMenuTrigger className="hero-pill-button" data-align-end={alignEnd ? 'true' : undefined}>
                {label}
                <ChevronDown aria-hidden="true" />
            </DropdownMenuTrigger>
            <DropdownMenuPortal>
                <DropdownMenuContent align="start" className="hero-menu" sideOffset={8} collisionPadding={12}>
                    {items.map((item) => (
                        <DropdownMenuItem key={item.key} asChild>
                            <Link
                                className="hero-menu-item"
                                data-state={item.state}
                                to={item.to}
                                aria-current={item.active ? 'page' : undefined}
                                // Long lists open at the current item instead of the top
                                ref={item.active ? (el) => el?.scrollIntoView({ block: 'center' }) : undefined}
                            >
                                {hasLead && (
                                    <span className="hero-menu-lead">
                                        {item.badge !== undefined
                                            ? <span className="hero-menu-badge">{item.badge}</span>
                                            : (item.active && <Check aria-hidden="true" />)}
                                    </span>
                                )}
                                <span className="hero-menu-text">
                                    <span className="hero-menu-label">{item.label}</span>
                                    {!!item.meta && <span className="hero-menu-meta">{item.meta}</span>}
                                    {!!item.state && <SeasonBadge state={item.state} />}
                                </span>
                            </Link>
                        </DropdownMenuItem>
                    ))}
                </DropdownMenuContent>
            </DropdownMenuPortal>
        </DropdownMenu>
    );
}

interface SeasonSwitcherProps {
    showId: number | string;
    seasons?: Season[];
    currentSeasonNumber: number;
    /** The show's `next_episode_to_air`: the season it belongs to is the one airing now */
    nextToAir?: { season_number?: number } | null;
}

/** The season picker beside the trail. Hidden for single-season shows. */
export function SeasonSwitcher(props: SeasonSwitcherProps) {
    const { showId, seasons = [], currentSeasonNumber, nextToAir } = props;
    const { t, formatRating } = useI18n();
    const now = new Date().getTime();
    if (seasons.length < 2) { return null; }
    return (
        <HeroMenu
            label={t('trail.seasons')}
            alignEnd
            items={seasons.map((season) => ({
                key: season.id ?? season.season_number ?? 0,
                to: `/show/${showId}/season/${season.season_number}`,
                label: seasonTitle(season.name, season.season_number ?? 0, t),
                meta: seasonMeta(season, t, formatRating),
                state: seasonState(season, nextToAir, now),
                active: season.season_number === currentSeasonNumber,
            }))}
        />
    );
}
