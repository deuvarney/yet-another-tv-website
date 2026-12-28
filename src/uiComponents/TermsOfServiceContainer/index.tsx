import { useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, Check } from 'lucide-react';
import { useI18n, type MessageKey } from '@/i18n';
import { useCalmMotion } from '@/hooks/useCalmMotion';
import PageHero from '../base/PageHero';
import ContentContainer from '../base/ContentContainer';
import './styles.scss';

interface Clause {
    key: MessageKey;
    /** Pieces of the text that are links (only the TMDB paragraph has one) */
    hasLink?: boolean;
}

interface Section {
    /** The address of the section on the page: /tos#storage */
    id: string;
    title: MessageKey;
    clauses: Clause[];
}

// The text of the terms, in order. The numbers (1, 1.1) are added when drawing, so they follow the language's digits and a new
// section or clause renumbers the rest by itself.
const SECTIONS: Section[] = [
    { id: 'api-key', title: 'tos.s1.title', clauses: [{ key: 'tos.s1.p1' }, { key: 'tos.s1.p2' }] },
    { id: 'storage', title: 'tos.s2.title', clauses: [{ key: 'tos.s2.p1' }, { key: 'tos.s2.p2' }, { key: 'tos.s2.p3' }, { key: 'tos.s2.p4' }] },
    { id: 'liability', title: 'tos.s3.title', clauses: [{ key: 'tos.s3.p1' }, { key: 'tos.s3.p2' }] },
    { id: 'content', title: 'tos.s4.title', clauses: [{ key: 'tos.s4.p1', hasLink: true }, { key: 'tos.s4.p2' }] },
    { id: 'amendments', title: 'tos.s5.title', clauses: [{ key: 'tos.s5.p1' }, { key: 'tos.s5.p2' }] },
];

const SUMMARY: MessageKey[] = ['tos.tldr1', 'tos.tldr2', 'tos.tldr3', 'tos.tldr4', 'tos.tldr5'];
const SUMMARY_ID = 'summary';

/** Moves to the section named in the address (#storage): opening the page with one, or choosing one from "On this page" */
function useScrollToSection() {
    const { hash } = useLocation();
    const calm = useCalmMotion();
    useEffect(() => {
        const target = hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
        if (!target) { return; }
        target.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' });
        // Keyboard and screen reader users continue reading from the heading, not from the link they pressed
        target.focus({ preventScroll: true });
    }, [hash, calm]);
}

function TermsOfServiceContainer() {
    const { t, rich, locale, formatNumber } = useI18n();
    useScrollToSection();

    const tags = { link: (text: React.ReactNode) => <a className="tos-link" href="https://www.themoviedb.org" target="_blank" rel="noopener noreferrer">{text}</a> };

    return (
        <div className="tos-page">
            <Helmet>
                <title>{t('tos.pageTitle')}</title>
            </Helmet>

            <PageHero className="tos-hero">
                <div className="page-hero-eyebrow">
                    <Link className="page-hero-eyebrow-back" to="/"><ArrowLeft aria-hidden="true" className="rtl:-scale-x-100" />{t('tos.back')}</Link>
                </div>
                <h1 className="page-hero-title">{t('tos.title')}</h1>
                <p className="page-hero-overview">{t('tos.intro')}</p>
                {locale !== 'en' && <p className="tos-hero-note">{t('tos.translationNote')}</p>}
            </PageHero>

            <div className="tos-layout">
                <ContentContainer className="tos-toc">
                    <nav aria-labelledby="tos-toc-title">
                        <p id="tos-toc-title" className="tos-toc-title">{t('tos.toc')}</p>
                        <ol>
                            <li><Link to={`#${SUMMARY_ID}`}>{t('tos.tldr')}</Link></li>
                            {SECTIONS.map((section, index) => (
                                <li key={section.id}>
                                    <Link to={`#${section.id}`}><span className="tos-toc-number">{formatNumber(index + 1)}</span>{t(section.title)}</Link>
                                </li>
                            ))}
                        </ol>
                    </nav>
                </ContentContainer>

                <div className="tos-content">
                    <ContentContainer className="tos-summary">
                        <h2 id={SUMMARY_ID} tabIndex={-1} className="section-title">{t('tos.tldr')}</h2>
                        <ul>
                            {SUMMARY.map((key) => (
                                <li key={key}><Check aria-hidden="true" />{t(key)}</li>
                            ))}
                        </ul>
                    </ContentContainer>

                    {SECTIONS.map((section, sectionIndex) => (
                        <ContentContainer key={section.id}>
                            <h2 id={section.id} tabIndex={-1} className="section-title">{formatNumber(sectionIndex + 1)}. {t(section.title)}</h2>
                            <ol className="tos-clauses">
                                {section.clauses.map((clause, clauseIndex) => (
                                    <li key={clause.key}>
                                        <span className="tos-clause-number" aria-hidden="true">{formatNumber(sectionIndex + 1)}.{formatNumber(clauseIndex + 1)}</span>
                                        <p>{clause.hasLink ? rich(clause.key, {}, tags) : t(clause.key)}</p>
                                    </li>
                                ))}
                            </ol>
                        </ContentContainer>
                    ))}
                </div>
            </div>
        </div>
    );
}

export default TermsOfServiceContainer;
