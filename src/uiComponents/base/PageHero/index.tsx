import { useState } from 'react';
import { useParallax } from '@/hooks/useParallax';
import './styles.scss';

interface PageHeroProps {
    /** Full URL of the picture behind the header (a backdrop or episode still). Optional: the hero still looks right without one. */
    image?: string;
    className?: string;
    children: React.ReactNode;
}

/**
 * The header block at the top of the show, season and episode pages: a picture that drifts slower than the
 * page (parallax) under a dark scrim, with the title content on top.
 */
export default function PageHero(props: PageHeroProps) {
    const { image, className = '', children } = props;
    const mediaRef = useParallax<HTMLDivElement>(0.3, 120);
    // Remember which image has loaded, so a new image fades in again instead of popping in
    const [loadedImage, setLoadedImage] = useState('');

    return (
        <header className={`page-hero ${className}`}>
            <div className="page-hero-media" ref={mediaRef} aria-hidden="true">
                {!!image && (
                    <img
                        src={image}
                        alt=""
                        decoding="async"
                        data-loaded={loadedImage === image ? 'true' : 'false'}
                        onLoad={() => setLoadedImage(image)}
                    />
                )}
            </div>
            <div className="page-hero-scrim" aria-hidden="true" />
            <div className="page-hero-content">{children}</div>
        </header>
    );
}
