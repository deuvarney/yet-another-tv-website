import { Star } from 'lucide-react';
import { useI18n } from '@/i18n';

interface ShowRatingProps {
    className?: string;
    rating: number;
}

export default function ShowRating(props: ShowRatingProps) {
    const { t, formatNumber } = useI18n();
    if (!props.rating) {
        return <p className={`opacity-60 ${props.className || ''}`}>{t('rating.notRated')}</p>;
    }
    const rating = formatNumber(props.rating, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    return (
        <p className={`inline-flex items-center gap-[4px] ${props.className || ''}`} aria-label={t('rating.aria', { rating })}>
            <Star aria-hidden="true" className="h-[1.1em] w-[1.1em] fill-amber-300 text-amber-300" />
            <span className="font-semibold">{rating}</span>
            <span className="opacity-60">{t('rating.outOfTen')}</span>
        </p>
    );
}
