import { useEffect, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { Star } from 'lucide-react';
import { genreName } from '@/constants/tvGenreMappings';
import { useI18n } from '@/i18n';
import { insetToCard } from './geometry';
import type { Peek } from './useShowPeek';
import './styles.scss';

const BACKDROP_BASE = 'https://image.tmdb.org/t/p/w780';

/** `imageBase` is what the show's backdrop path is appended to: TMDB's image server unless a story supplies its own pictures */
export function ShowPeek({ peek, onClose, imageBase = BACKDROP_BASE }: { peek: Peek; onClose: () => void; imageBase?: string }) {
    const { t, formatNumber } = useI18n();
    const { show, panel, card } = peek;
    const [open, setOpen] = useState(false);
    // Start cut down to the card, and open on the next frame (the transition is in styles.scss; Calm mode makes it instant)
    useEffect(() => {
        const frame = requestAnimationFrame(() => setOpen(true));
        return () => cancelAnimationFrame(frame);
    }, []);

    const [top, right, bottom, left] = insetToCard(panel, card);
    const genres = show.genre_ids.map((id) => genreName(id, t)).filter(Boolean).slice(0, 3).join(' · ');
    const meta = [show.first_air_date?.slice(0, 4), show.origin_country?.[0]].filter(Boolean).join(' · ');
    const style = {
        left: panel.left, top: panel.top, width: panel.width, height: panel.height,
        '--from': `${top}px ${right}px ${bottom}px ${left}px`,
        backgroundImage: show.backdrop_path ? `url(${imageBase}${show.backdrop_path})` : undefined,
    } as CSSProperties;

    return (
        <Link to={`/show/${show.id}`} className="show-peek" data-open={open} aria-hidden="true" tabIndex={-1} style={style} onPointerLeave={onClose} data-testid="show-peek">
            <div className="show-peek-body">
                <p className="show-peek-title">{show.name || show.original_name}</p>
                <p className="show-peek-meta">
                    {!!show.vote_average && <span className="show-peek-rating"><Star aria-hidden="true" />{formatNumber(show.vote_average, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</span>}
                    {meta}
                </p>
                {!!genres && <p className="show-peek-genres">{genres}</p>}
                {!!show.overview && <p className="show-peek-overview">{show.overview}</p>}
            </div>
        </Link>
    );
}
