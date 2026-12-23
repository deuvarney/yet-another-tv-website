import { useI18n } from '@/i18n';
import './styles.scss';

/** A shimmering bar. Width is any CSS length; sizes are in rem-of-10px to match the rest of the styles. */
export function SkeletonLine(props: { width?: string; height?: string; className?: string }) {
    return <div className={`sk-line skeleton ${props.className ?? ''}`} style={{ width: props.width ?? '100%', height: props.height ?? '1.6rem' }} />;
}

/** Stand-in for a PageHero while the page's data loads: same size and position, so the page doesn't jump when it arrives */
export function HeroSkeleton(props: { withPoster?: boolean }) {
    const { t } = useI18n();
    return (
        <div className="sk-hero" role="status" aria-label={t('common.loadingShort')}>
            {props.withPoster && <div className="sk-hero-poster skeleton" />}
            <div className="sk-hero-text">
                <SkeletonLine width="55%" height="4.4rem" />
                <SkeletonLine width="30%" height="1.8rem" />
                <div className="sk-chips">
                    <SkeletonLine width="11rem" height="3.2rem" className="sk-pill" />
                    <SkeletonLine width="9rem" height="3.2rem" className="sk-pill" />
                    <SkeletonLine width="8rem" height="3.2rem" className="sk-pill" />
                </div>
                <SkeletonLine width="95%" />
                <SkeletonLine width="88%" />
                <SkeletonLine width="60%" />
            </div>
        </div>
    );
}

/** A frosted panel with a heading bar and a few lines, for the sections under the hero */
export function PanelSkeleton(props: { lines?: number; tall?: boolean }) {
    const lines = props.lines ?? 3;
    return (
        <div className="content-container sk-panel" aria-hidden="true">
            <SkeletonLine width="18rem" height="2.4rem" />
            {props.tall
                ? <div className="sk-row">{Array.from({ length: 5 }, (_, i) => <div key={i} className="sk-person"><div className="skeleton" /><SkeletonLine width="80%" height="1.3rem" /></div>)}</div>
                : Array.from({ length: lines }, (_, i) => <SkeletonLine key={i} width={i === lines - 1 ? '55%' : '100%'} />)}
        </div>
    );
}

/** Rows for the left sidebar while the list loads */
export function SidebarSkeleton(props: { rows?: number }) {
    return (
        <>
            {Array.from({ length: props.rows ?? 6 }, (_, i) => (
                <li key={i} className="sk-side-row" aria-hidden="true">
                    <SkeletonLine width="2.4rem" height="2.4rem" className="sk-pill" />
                    <SkeletonLine width={`${55 + (i * 13) % 35}%`} height="1.5rem" />
                </li>
            ))}
        </>
    );
}
