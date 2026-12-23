import { useState, useEffect, useRef } from 'react';
import PersonSVG from '../PlaceholderPersonSVG';
import PlaceHolderPersonLoadingSVG from '../PlaceHolderPersonLoadingSVG';

interface ImageLoaderProps {
    src: string;
    alt: string;
    fallbackComp?: React.ReactNode;
    placeholderComp?: React.ReactNode;
    className?: string;
    aspectRatio?: string;
    /** Load right away instead of waiting until the image is near the viewport (e.g. carousel slides that are off-screen but about to rotate in) */
    eager?: boolean;
    /** Called once the image has finished loading, or failed (so callers can wait for it) */
    onSettled?: () => void;
    // Add other properties as needed
  }

    /**
     * A component that loads an image with a placeholder and a fallback image in case of loading failure.
     * 
     * @param {Object} props
     * @param {string} props.src The URL of the image to load.
     * @param {string} props.alt The alt text of the image.
     * @param {ReactNode} [props.placeholderComp] A React component to render as a placeholder while the image is loading.
     * @param {ReactNode} [props.fallbackComp] A React component to render if the image fails to load.
     * @param {Object} [props.rest] Any additional props to pass to the img element.
     * 
     * @example
     * import ImageLoader from '../ImageLoader';
     * 
     * const MyComponent = () => {
     *     return (
     *         <ImageLoader
     *             src="https://example.com/image.jpg"
     *             alt="An example image"
     *         />
     *     );
     * };
     */
const ImageLoader = (props: ImageLoaderProps) => {
    const {
        src,
        alt,
        placeholderComp = null,
        fallbackComp = null,
        aspectRatio = '',
        eager = false,
        onSettled,
        ...rest
    } = props;
    const [imageLoaded, setImageLoaded] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const containerRef = useRef<HTMLDivElement>(null);
    // Always call the latest callback without making it a dependency of the loading effect
    const onSettledRef = useRef(onSettled);
    useEffect(() => { onSettledRef.current = onSettled; });
    // Without IntersectionObserver (very old browsers) just load everything straight away
    const [isNearViewport, setIsNearViewport] = useState(eager || typeof IntersectionObserver === 'undefined');

    // Lazy loading: don't request the image until its placeholder is close to the viewport
    useEffect(() => {
        const el = containerRef.current;
        if (isNearViewport || !el) return;
        const observer = new IntersectionObserver((entries) => {
            if (entries.some((entry) => entry.isIntersecting)) {
                setIsNearViewport(true);
                observer.disconnect();
            }
        }, { rootMargin: '400px 0px' });
        observer.observe(el);
        return () => observer.disconnect();
    }, [isNearViewport]);

    useEffect(() => {
        if (!isNearViewport) return;
        let cancelled = false;
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => {
            if (cancelled) return;
            setImageLoaded(true);
            setIsLoading(false);
            onSettledRef.current?.();
        };
        img.onerror = () => {
            // Fallback if image fails to load
            if (cancelled) return;
            setImageLoaded(false);
            setIsLoading(false);
            onSettledRef.current?.();
        };
        img.src = src;
        return () => { cancelled = true; };
    }, [src, isNearViewport]);

    // Default fallback if no SVG provided
    const DefaultPlaceholder = (
        fallbackComp ||
        <PersonSVG {...rest}/>
    );

    return (
        <div
            ref={containerRef}
            style={{ 
                position: 'relative',
                ...(aspectRatio && {aspectRatio})
            }}>
            {isLoading && (placeholderComp || <PlaceHolderPersonLoadingSVG {...rest}/>)}
            {!isLoading && (imageLoaded ? (
                <img
                    src={src}
                    alt={alt}
                    decoding="async"
                    style={{
                        top: 0,
                        left: 0,
                    }}
                    {...rest}
                    // Fade in instead of popping in once loaded
                    className={`yatw-img-fade ${rest.className ?? ''}`}
                />
            ) : DefaultPlaceholder)}
        </div>
    );
};

export default ImageLoader;
