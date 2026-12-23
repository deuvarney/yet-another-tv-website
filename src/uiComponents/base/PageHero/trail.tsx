import { Link } from 'react-router-dom';
import { ArrowLeft, Check, ChevronDown, ChevronRight } from 'lucide-react';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from '@radix-ui/react-dropdown-menu';
import type { Season } from '@/types/themoviedbTypes';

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
    const { showId, showName = 'Show', seasonNumber, seasonName, backOnly, children } = props;
    return (
        <nav className="page-hero-eyebrow" aria-label="Breadcrumb">
            {backOnly
                ? <Link className="page-hero-eyebrow-back" to={`/show/${showId}`}><ArrowLeft aria-hidden="true" />{showName}</Link>
                : <Link to={`/show/${showId}`}>{showName}</Link>}
            {seasonNumber !== undefined && !backOnly && (
                <>
                    <ChevronRight className="page-hero-eyebrow-sep" aria-hidden="true" />
                    <Link to={`/show/${showId}/season/${seasonNumber}`}>{seasonName || `Season ${seasonNumber}`}</Link>
                </>
            )}
            {children}
        </nav>
    );
}

interface SeasonSwitcherProps {
    showId: number | string;
    seasons?: Season[];
    currentSeasonNumber: number;
}

/** A pill that opens the list of seasons. Hidden for single-season shows. */
export function SeasonSwitcher(props: SeasonSwitcherProps) {
    const { showId, seasons = [], currentSeasonNumber } = props;
    if (seasons.length < 2) { return null; }
    return (
        <DropdownMenu>
            <DropdownMenuTrigger className="hero-pill-button">
                Seasons
                <ChevronDown aria-hidden="true" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="hero-menu" sideOffset={8}>
                {seasons.map((season) => (
                    <DropdownMenuItem key={season.id ?? season.season_number} asChild>
                        <Link className="hero-menu-item" to={`/show/${showId}/season/${season.season_number}`} aria-current={season.season_number === currentSeasonNumber ? 'page' : undefined}>
                            <span className="hero-menu-check">{season.season_number === currentSeasonNumber && <Check aria-hidden="true" />}</span>
                            {season.name}
                        </Link>
                    </DropdownMenuItem>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
