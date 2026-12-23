import { useI18n } from '@/i18n';

export function OverviewLabel() {
    const { t } = useI18n();
    return <>{t('season.overview')}</>;
}

export function EpisodeNumber({ number }: { number: number }) {
    const { t, formatNumber } = useI18n();
    return <span className="episode-nav-number" aria-label={t('episode.number', { number })}>{formatNumber(number, { useGrouping: false })}</span>;
}
