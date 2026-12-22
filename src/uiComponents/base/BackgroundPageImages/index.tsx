import './styles.scss'
import PlaceholderSVG from './backgroundShapes.svg'
import { useState, useEffect } from 'react';


interface BackgroundPageImagesProps {
    children: React.ReactNode;
    backdropPath: string;
}

export default function BackgroundPageImages(props: BackgroundPageImagesProps) {

    const backgroundImageEndpoint = `https://image.tmdb.org/t/p/original${props.backdropPath}`;
    // The backdrop that has finished downloading; the placeholder shows until it matches the requested one
    const [loadedImage, setLoadedImage] = useState('');

    useEffect(() => {
        let cancelled = false;
        const img = new Image();
        img.onload = () => {
            // A newer backdrop may have been requested while this one was downloading
            if (!cancelled) {
                setLoadedImage(backgroundImageEndpoint);
            }
        };
        img.src = backgroundImageEndpoint;
        return () => { cancelled = true; };
    }, [backgroundImageEndpoint]);

    const backgroundImage = loadedImage === backgroundImageEndpoint ? backgroundImageEndpoint : PlaceholderSVG;

    return(
        <div className="BackgroundPageImages"
            style={{ 
                backgroundImage: `url(${backgroundImage})`
                }}>
                {props.children}
        </div>
    );
}