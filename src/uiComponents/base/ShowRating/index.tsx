import { Star } from 'lucide-react';

interface ShowRatingProps {
    className?: string;
    rating: number;
}

export default function ShowRating(props: ShowRatingProps) {
    if (!props.rating) {
        return <p className={`opacity-60 ${props.className || ''}`}>Not rated</p>;
    }
    return (
        <p className={`inline-flex items-center gap-[4px] ${props.className || ''}`} aria-label={`Rated ${props.rating.toFixed(1)} out of 10`}>
            <Star aria-hidden="true" className="h-[1.1em] w-[1.1em] fill-amber-300 text-amber-300" />
            <span className="font-semibold">{props.rating.toFixed(1)}</span>
            <span className="opacity-60">/10</span>
        </p>
    );
}
