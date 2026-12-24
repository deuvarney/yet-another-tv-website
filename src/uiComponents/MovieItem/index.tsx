import { useEffect } from 'react';
import { Star } from 'lucide-react';
import ImageLoader from '../base/ImageLoader';
import { PlaceholderPosterImageSVG } from '../base/PlaceHolderImageSVG';
import './styles.scss';
import { Show } from '@/types/themoviedbTypes';
import { useI18n } from '@/i18n';

// If a poster hasn't settled after this long (slow network, or it's far below the fold and not requested yet) stop holding the others back
const SETTLE_TIMEOUT_MS = 4000;

interface MovieImagePosterProps {
    poster_path: Show["poster_path"];
    name: Show["name"];
    onSettled: () => void;
}

function MovieImagePoster(props: MovieImagePosterProps) {
    const { t } = useI18n();
    return props.poster_path ?
        <ImageLoader
            src={`https://image.tmdb.org/t/p/w342${props.poster_path}`}
            alt={t('search.posterAlt', { name: props.name })}
            aspectRatio='2/3'
            className='movie-image'
            releaseWhenFar
            onSettled={props.onSettled}
            placeholderComp={<div className='movie-image' aria-hidden='true' />}
            fallbackComp={<PlaceholderPosterImageSVG className='movie-image' />}
        />
        : <PlaceholderPosterImageSVG className='movie-image' />;
}

type MovieItemProps = Show & {
    /** Reveal the poster, rating and title (the frame and shimmer skeleton are always visible). Defaults to revealed. */
    isRevealed?: boolean;
    /** Stagger between cards that are revealed together */
    revealDelayMs?: number;
    /** Reports when this card's poster is ready to show (loaded, failed, missing or timed out) */
    onSettled?: (id: number) => void;
};

function MovieItem(props: MovieItemProps) {
    const { id, poster_path, name, original_name, year, first_air_date, origin_country, vote_average, isRevealed = true, revealDelayMs = 0, onSettled } = props;
    const { t, formatNumber } = useI18n();
    const subtitle = [year || first_air_date?.slice(0, 4), origin_country?.[0]].filter(Boolean).join(' · ');

    // A card with no poster to wait for is ready straight away; every card has a timeout so one stalled image can't block the grid
    useEffect(() => {
        if (!onSettled) { return; }
        if (!poster_path) { onSettled(id); return; }
        const timer = setTimeout(() => onSettled(id), SETTLE_TIMEOUT_MS);
        return () => clearTimeout(timer);
    }, [id, poster_path, onSettled]);

    return (
        <div className="movie-item" data-ready={isRevealed ? 'true' : 'false'} style={{ '--d': `${revealDelayMs}ms` } as React.CSSProperties}>
            <div className="movie-poster">
                <MovieImagePoster poster_path={poster_path} name={name} onSettled={() => onSettled?.(id)} />
            </div>
            {!!vote_average && (
                <span className="movie-rating" aria-label={t('rating.aria', { rating: formatNumber(vote_average, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) })}>
                    <Star aria-hidden="true" />
                    {formatNumber(vote_average, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
                </span>
            )}
            <div className='movie-name-cont'>
                <p className="movie-name">{name || original_name}</p>
                {!!subtitle && <p className="movie-release-date">{subtitle}</p>}
            </div>
        </div>
    );
}

export default MovieItem;
