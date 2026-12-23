import './styles.scss'
import PlaceholderSVG from './backgroundShapes.svg'
import { useState, useEffect } from 'react';
import { useParallax } from '@/hooks/useParallax';


interface BackgroundPageImagesProps {
    children: React.ReactNode;
    backdropPath: string;
}

export default function BackgroundPageImages(props: BackgroundPageImagesProps) {

    const backgroundImageEndpoint = `https://image.tmdb.org/t/p/original${props.backdropPath}`;
    // The backdrop that has finished downloading, and the one it replaced (kept underneath so swapping fades instead of flashing the placeholder)
    const [images, setImages] = useState<{ current: string; previous: string }>({ current: '', previous: '' });
    const parallaxRef = useParallax<HTMLDivElement>(0.12, 90);

    useEffect(() => {
        let cancelled = false;
        const img = new Image();
        img.onload = () => {
            // A newer backdrop may have been requested while this one was downloading
            if (!cancelled) {
                setImages((state) => state.current === backgroundImageEndpoint ? state : { current: backgroundImageEndpoint, previous: state.current });
            }
        };
        img.src = backgroundImageEndpoint;
        return () => { cancelled = true; };
    }, [backgroundImageEndpoint]);

    return(
        <div className="BackgroundPageImages" style={{ backgroundImage: `url(${PlaceholderSVG})` }}>
            {/* A fixed layer that drifts slower than the page as you scroll */}
            <div className="BackgroundPageImages-layer" ref={parallaxRef} aria-hidden="true">
                {!!images.previous && <div className="BackgroundPageImages-image" style={{ backgroundImage: `url(${images.previous})` }} />}
                {!!images.current && <div key={images.current} className="BackgroundPageImages-image yatw-img-fade" style={{ backgroundImage: `url(${images.current})`, animationDuration: '1.2s' }} />}
            </div>
            {props.children}
        </div>
    );
}
