import { CalendarClock } from 'lucide-react';
import { formatAirDate } from '@/utils/formatAirDate';
import './styles.scss';

/** "Airs Dec 29": shown in the sidebar for episodes that have not aired yet */
export function EpisodeAirDate(props: { date: string }) {
    return (
        <span className="episode-airs">
            <CalendarClock aria-hidden="true" />
            <span><span className="sr-only">Airs on </span><span aria-hidden="true">Airs </span>{formatAirDate(props.date)}</span>
        </span>
    );
}

interface SeasonBadgeProps {
    state: 'airing' | 'upcoming';
}

/** Where a season is in its run, as a small pill in the sidebar */
export function SeasonBadge(props: SeasonBadgeProps) {
    return (
        <span className="season-badge" data-state={props.state}>
            {props.state === 'airing' ? 'Airing now' : 'Upcoming'}
        </span>
    );
}
