import './styles.scss'
import PlaceholderSVG from './backgroundShapes.svg'
import { useState, useEffect } from 'react';


interface BackgroundPageImagesProps {
    children: React.ReactNode;
    backdropPath: string;
}

export default function BackgroundPageImages(props: BackgroundPageImagesProps) {

  const [backgroundImage, setBackgroundImage] = useState(PlaceholderSVG);

    useEffect(() => {
        let cancelled = false;
        setBackgroundImage(PlaceholderSVG);
        const img = new Image();
        const backgroundImageEndpoint = `https://image.tmdb.org/t/p/original${props.backdropPath}`
        img.onload = () => {
            // A newer backdrop may have been requested while this one was downloading
            if (!cancelled) {
                setBackgroundImage(backgroundImageEndpoint);
            }
        };
        img.src = backgroundImageEndpoint;
        return () => { cancelled = true; };
    }, [props.backdropPath]);

    return(
        <div className="BackgroundPageImages"
            style={{ 
                backgroundImage: `url(${backgroundImage})`
                }}>
                {props.children}
        </div>
    );
}