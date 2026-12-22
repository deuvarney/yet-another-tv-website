import { Star } from 'lucide-react';
import ImageLoader from '../base/ImageLoader';
import { PlaceholderPosterImageSVG } from '../base/PlaceHolderImageSVG';
import './styles.scss';
import { Show } from '@/types/themoviedbTypes';

interface MovieImagePosterProps {
    poster_path: Show["poster_path"];
    name: Show["name"];
}

function MovieImagePoster(props: MovieImagePosterProps) {
    return props.poster_path ?
        <ImageLoader
            src={`https://image.tmdb.org/t/p/w342${props.poster_path}`}
            alt={`Poster image of ${props.name}`}
            aspectRatio='2/3'
            className='movie-image'
            placeholderComp={<div className='skeleton movie-image' aria-hidden='true' />}
            fallbackComp={<PlaceholderPosterImageSVG className='movie-image' />}
        />
        : <PlaceholderPosterImageSVG className='movie-image' />;
}

function MovieItem(props: Show) {
    const { id, poster_path, name, original_name, year, first_air_date, origin_country, vote_average } = props;
    const subtitle = [year || first_air_date?.slice(0, 4), origin_country?.[0]].filter(Boolean).join(' · ');
    return (
        <div className="movie-item" key={id}>
            <MovieImagePoster poster_path={poster_path} name={name} />
            {!!vote_average && (
                <span className="movie-rating" aria-label={`Rated ${vote_average.toFixed(1)} out of 10`}>
                    <Star aria-hidden="true" />
                    {vote_average.toFixed(1)}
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
