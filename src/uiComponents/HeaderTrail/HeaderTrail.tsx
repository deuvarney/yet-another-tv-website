import { Link } from 'react-router-dom';
import { ChevronRight, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/i18n';
import { useCalmMotion } from '@/hooks/useCalmMotion';
import type { TrailPart } from './trailParts';
import './styles.scss';

interface HeaderTrailProps {
    parts: TrailPart[];
    /** Opens the search bar (and puts the cursor in it) */
    onSearch: () => void;
    /** Faded out: the search bar has the slot. Still reachable by keyboard, which brings it back. */
    faded?: boolean;
    /** Not on offer at all (the page's own heading is in view): out of the tab order and hidden from assistive technology */
    inert?: boolean;
}

/**
 * Where you are, in the header's search slot: "Show > Season 2 > Episode 3". Long names are cut with an ellipsis (the full text is
 * still in the page, and in the tooltip). All but the last part go up a level; the last is the page you are on and scrolls to its top.
 * A search button stays at the end, so search is one tap away.
 */
export function HeaderTrail(props: HeaderTrailProps) {
    const { parts, onSearch, faded, inert } = props;
    const { t } = useI18n();
    const calm = useCalmMotion();

    return (
        <nav className="app-header-trail" aria-label={t('header.trailLabel')} data-faded={faded ? 'true' : undefined} inert={inert}>
            <ol className="app-header-trail-list">
                {parts.map((part) => (
                    <li key={part.key} className="app-header-trail-item" data-part={part.key} data-current={part.to ? undefined : 'true'}>
                        {part.key !== 'show' && <ChevronRight className="app-header-trail-sep rtl:-scale-x-100" aria-hidden="true" />}
                        {part.to
                            ? <Link to={part.to} title={part.label}>{part.label}</Link>
                            : <button type="button" aria-current="page" title={part.label} onClick={() => window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' })}>{part.label}</button>}
                    </li>
                ))}
            </ol>
            <Button type="button" variant="ghost" size="icon" className="app-header-trail-search" aria-label={t('header.search')} title={t('header.search')} onClick={onSearch}>
                <Search aria-hidden="true" />
            </Button>
        </nav>
    );
}
