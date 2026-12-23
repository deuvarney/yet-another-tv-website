import { useId } from 'react';
import { useI18n } from '@/i18n';
import './styles.scss';

/**
 * Stand-in portrait for people without a photo: a soft studio-style backdrop with a slowly turning halo, a shaded
 * head-and-shoulders figure, and eyes that look around and blink. Animations are CSS (see styles.scss) so they stop
 * for people who prefer reduced motion.
 */
export default function PersonSVG(props: React.SVGProps<SVGSVGElement>) {
    const { className = '', ...rest } = props;
    const { t } = useI18n();
    // Gradient ids must be unique per instance: a whole row of these can be on the page at once
    const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
    const id = (name: string) => `${name}-${uid}`;
    const ref = (name: string) => `url(#${id(name)})`;

    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 120 180"
            width={120}
            height={180}
            preserveAspectRatio="xMidYMid slice"
            role="img"
            aria-label={t('image.noPhoto')}
            className={`person-ph ${className}`}
            {...rest}
        >
            <defs>
                <linearGradient id={id('bg')} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#3a4260" />
                    <stop offset="1" stopColor="#1a1e2c" />
                </linearGradient>
                <radialGradient id={id('glow')} cx="0.5" cy="0.42" r="0.55">
                    <stop offset="0" stopColor="var(--yatw-accent)" stopOpacity="0.38" />
                    <stop offset="1" stopColor="var(--yatw-accent)" stopOpacity="0" />
                </radialGradient>
                <linearGradient id={id('shirt')} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#7b86a8" />
                    <stop offset="1" stopColor="#434b69" />
                </linearGradient>
                <radialGradient id={id('skin')} cx="0.4" cy="0.32" r="0.8">
                    <stop offset="0" stopColor="#e6eaf3" />
                    <stop offset="1" stopColor="#9aa4bf" />
                </radialGradient>
                <linearGradient id={id('hair')} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#56608a" />
                    <stop offset="1" stopColor="#2b3148" />
                </linearGradient>
                <linearGradient id={id('sweep')} x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0" stopColor="#fff" stopOpacity="0" />
                    <stop offset="0.5" stopColor="#fff" stopOpacity="0.12" />
                    <stop offset="1" stopColor="#fff" stopOpacity="0" />
                </linearGradient>
                <clipPath id={id('frame')}><rect width="120" height="180" /></clipPath>
            </defs>

            <g clipPath={ref('frame')}>
                <rect width="120" height="180" fill={ref('bg')} />
                <rect width="120" height="180" fill={ref('glow')} />

                {/* Slowly turning dashed halo + a few specks, for depth */}
                <g className="person-ph-halo">
                    <circle cx="60" cy="74" r="54" fill="none" stroke="#fff" strokeOpacity="0.14" strokeWidth="0.8" strokeDasharray="2 5" />
                    <circle cx="60" cy="74" r="44" fill="none" stroke="var(--yatw-accent-light)" strokeOpacity="0.16" strokeWidth="0.6" />
                    <circle cx="114" cy="74" r="1.6" fill="var(--yatw-accent-light)" fillOpacity="0.7" />
                </g>
                <circle cx="16" cy="30" r="1.2" fill="#fff" fillOpacity="0.35" className="person-ph-spark" />
                <circle cx="102" cy="22" r="1" fill="#fff" fillOpacity="0.35" className="person-ph-spark person-ph-spark-2" />
                <circle cx="96" cy="120" r="1.3" fill="#fff" fillOpacity="0.3" className="person-ph-spark person-ph-spark-3" />

                <g className="person-ph-figure">
                    {/* Shoulders, shirt and collar */}
                    <path d="M4 182 C4 142 28 124 60 124 C92 124 116 142 116 182 Z" fill={ref('shirt')} />
                    <path d="M42 126 L60 156 L78 126 C70 130 50 130 42 126 Z" fill="#e8ecf5" fillOpacity="0.9" />
                    <path d="M42 126 L60 156 L52 128 Z" fill="#c9d0e2" />
                    <path d="M78 126 L60 156 L68 128 Z" fill="#d6dcec" />

                    {/* Neck, with a soft shadow under the chin */}
                    <rect x="50" y="98" width="20" height="30" rx="8" fill="#8f99b5" />
                    <path d="M50 100 L70 100 L70 108 Q60 114 50 108 Z" fill="#6c7593" fillOpacity="0.55" />

                    {/* Ears, head */}
                    <ellipse cx="34.5" cy="73" rx="4" ry="7" fill="#9aa4bf" />
                    <ellipse cx="85.5" cy="73" rx="4" ry="7" fill="#9aa4bf" />
                    <ellipse cx="60" cy="72" rx="25" ry="31" fill={ref('skin')} />

                    {/* Hair */}
                    <path d="M33 70 C29 38 45 25 61 25 C79 25 92 38 87 70 C84 54 76 46 62 46 C49 46 38 53 33 70 Z" fill={ref('hair')} />
                    <path d="M44 33 C52 28 66 27 76 32" fill="none" stroke="#fff" strokeOpacity="0.22" strokeWidth="1.6" strokeLinecap="round" />

                    {/* Cheeks, brows, nose and mouth */}
                    <ellipse cx="43" cy="84" rx="6" ry="3.6" fill="#f0a6b8" fillOpacity="0.22" />
                    <ellipse cx="77" cy="84" rx="6" ry="3.6" fill="#f0a6b8" fillOpacity="0.22" />
                    <path d="M41.5 61 Q49 56.5 56 60" fill="none" stroke="#3d4562" strokeWidth="2" strokeLinecap="round" />
                    <path d="M64 60 Q71 56.5 78.5 61" fill="none" stroke="#3d4562" strokeWidth="2" strokeLinecap="round" />
                    <path d="M60 71 Q57 80 59 82.5 Q61.5 83.5 64 82" fill="none" stroke="#7a84a3" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M51 91 Q60 97.5 69 91" fill="none" stroke="#6a7494" strokeWidth="1.8" strokeLinecap="round" />

                    {/* Eyes: they look around, and blink now and then */}
                    {[49, 71].map((cx) => (
                        <g key={cx} transform={`translate(${cx} 69)`}>
                            <g className="person-ph-eye">
                                <ellipse rx="6.6" ry="4.9" fill="#fff" />
                                <g className="person-ph-pupil">
                                    <circle r="3.3" fill="#4a5a86" />
                                    <circle r="1.7" fill="#0d1018" />
                                    <circle cx="1.1" cy="-1.2" r="0.9" fill="#fff" fillOpacity="0.9" />
                                </g>
                                <path d="M-6.6 0 A6.6 4.9 0 0 1 6.6 0" fill="none" stroke="#3d4562" strokeWidth="1.2" strokeLinecap="round" />
                            </g>
                        </g>
                    ))}
                </g>

                {/* A slow light sweep across the whole card */}
                <rect className="person-ph-sweep" x="-60" y="0" width="60" height="180" fill={ref('sweep')} />
            </g>
        </svg>
    );
}
