import { useMemo, useState } from "react";
import { Maximize2, Play, WifiOff, X } from "lucide-react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { AspectRatio } from "@/components/ui/aspect-ratio";
import { Button } from "@/components/ui/button";
import { Video } from "@/modules/moviedb-promise-main/dist";
import { useI18n, type MessageKey } from "@/i18n";
import { useOnline } from "../../Pwa/useOnline";

import './styles.scss';

interface VideoDialogListProps {
    videos: Video[];
}

// Most interesting first: a trailer beats a recap
const TYPE_ORDER = ['Trailer', 'Teaser', 'Clip', 'Featurette', 'Behind the Scenes', 'Bloopers'];
const INITIAL_VISIBLE = 6;

/** TMDB's video types are English words; the ones we know are shown in the site's language, others as they come */
const TYPE_LABELS: Record<string, MessageKey> = {
    'Trailer': 'video.type.trailer',
    'Teaser': 'video.type.teaser',
    'Clip': 'video.type.clip',
    'Featurette': 'video.type.featurette',
    'Behind the Scenes': 'video.type.behindTheScenes',
    'Bloopers': 'video.type.bloopers',
};

function typeRank(type: Video['type']) {
    const rank = TYPE_ORDER.indexOf(type ?? '');
    return rank === -1 ? TYPE_ORDER.length : rank;
}

/**
 * Playable videos from TMDB: English YouTube videos only (TMDB also lists Vimeo, which can't be embedded the same way),
 * de-duplicated by video key and ordered trailers first.
 */
function getPlayableVideos(videos: Video[]) {
    const byKey = new Map<string, Video & { key: string }>();
    for (const video of videos || []) {
        if (video.key && video.site === 'YouTube' && video.iso_639_1 === 'en' && !byKey.has(video.key)) {
            byKey.set(video.key, video as Video & { key: string });
        }
    }
    // Array.prototype.sort is stable, so TMDB's own order is kept within a type
    return Array.from(byKey.values()).sort((a, b) => typeRank(a.type) - typeRank(b.type));
}

/**
 * A grid of video thumbnails. Nothing is loaded from YouTube's player until the viewer asks:
 *  - clicking a thumbnail plays that video right there in its card (one at a time);
 *  - the expand button opens it in a large dialog instead.
 * Until then the cards only use a still image: the embed talks to YouTube/Google ad and streaming hosts.
 */
export default function VideoDialogList(props: VideoDialogListProps) {
    const { t } = useI18n();
    // The list is saved with the page, but YouTube's thumbnails and player are not: offline they would be broken boxes and an empty frame
    const online = useOnline();
    const typeLabel = (type: Video['type']) => (type && TYPE_LABELS[type] ? t(TYPE_LABELS[type]) : type ?? '');
    const videos = useMemo(() => getPlayableVideos(props.videos), [props.videos]);
    const [showAll, setShowAll] = useState(false);
    const [playingKey, setPlayingKey] = useState<string | null>(null);
    const [dialogKey, setDialogKey] = useState<string | null>(null);
    const visibleVideos = showAll ? videos : videos.slice(0, INITIAL_VISIBLE);
    const hiddenCount = videos.length - visibleVideos.length;
    const dialogVideo = videos.find((video) => video.key === dialogKey);

    if (!videos.length) { return null; }

    function embedUrl(key: string) {
        // youtube-nocookie: no tracking cookies until the viewer plays; rel=0: only suggest videos from the same channel
        return `https://www.youtube-nocookie.com/embed/${key}?autoplay=1&rel=0`;
    }

    return (
        <div className="VideoDialogList-cont">
            {!online && <p className="VideoDialogList-offline" role="status"><WifiOff aria-hidden="true" />{t('video.offline')}</p>}
            <div className="VideoDialogList-grid">
                {visibleVideos.map((video, idx) => {
                    const isPlaying = playingKey === video.key;
                    return (
                        <article
                            key={video.key}
                            className="VideoDialogList-card"
                            data-featured={idx === 0 && videos.length > 1 ? 'true' : undefined}
                            data-playing={isPlaying ? 'true' : undefined}
                            style={{ '--i': idx } as React.CSSProperties}
                        >
                            <div className="VideoDialogList-thumb">
                                {isPlaying ? (
                                    <iframe
                                        className="VideoDialogList-content-iframe"
                                        src={embedUrl(video.key)}
                                        title={video.name}
                                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                                        referrerPolicy="strict-origin-when-cross-origin"
                                        allowFullScreen
                                    />
                                ) : (
                                    <button
                                        type="button"
                                        className="VideoDialogList-thumb-button"
                                        onClick={() => setPlayingKey(video.key)}
                                        disabled={!online}
                                        aria-label={video.type ? t('video.playTyped', { type: typeLabel(video.type), name: video.name }) : t('video.play', { name: video.name })}
                                    >
                                        <img
                                            // hqdefault is 4:3 with letterbox bars; cropping it to 16:9 leaves exactly the picture
                                            src={`https://i.ytimg.com/vi/${video.key}/hqdefault.jpg`}
                                            alt=""
                                            loading="lazy"
                                            decoding="async"
                                        />
                                        <span className="VideoDialogList-play" aria-hidden="true"><Play /></span>
                                        {!!video.type && <span className="VideoDialogList-badge">{typeLabel(video.type)}</span>}
                                    </button>
                                )}
                            </div>
                            <div className="VideoDialogList-card-footer">
                                <span className="VideoDialogList-card-title">{video.name}</span>
                                <span className="VideoDialogList-card-actions">
                                    {isPlaying && (
                                        <button type="button" className="VideoDialogList-icon-button" onClick={() => setPlayingKey(null)} aria-label={t('video.stopNamed', { name: video.name })} title={t('video.stop')}>
                                            <X aria-hidden="true" />
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        className="VideoDialogList-icon-button"
                                        // The dialog gets its own player, so stop the inline one rather than playing both
                                        onClick={() => { setPlayingKey(null); setDialogKey(video.key); }}
                                        disabled={!online}
                                        aria-label={t('video.largerNamed', { name: video.name })}
                                        title={t('video.larger')}
                                    >
                                        <Maximize2 aria-hidden="true" />
                                    </button>
                                </span>
                            </div>
                        </article>
                    );
                })}
            </div>
            {hiddenCount > 0 && (
                <div className="VideoDialogList-more">
                    <Button variant="secondary" className="h-[40px] px-[24px] text-[15px]" onClick={() => setShowAll(true)}>
                        {t('video.showMore', { count: hiddenCount })}
                    </Button>
                </div>
            )}

            <Dialog open={!!dialogVideo} onOpenChange={(open) => { if (!open) { setDialogKey(null); } }}>
                {!!dialogVideo && (
                    <DialogContent className="w-[94vw] max-w-[min(1100px,94vw)] gap-0 overflow-hidden rounded-2xl border-white/10 bg-[#12141b] p-0">
                        <DialogHeader className="px-[20px] pt-[18px] pb-[14px] pe-[56px]">
                            <DialogTitle className="text-[22px] leading-snug">{dialogVideo.name}</DialogTitle>
                            <DialogDescription className="text-[15px]">
                                {typeLabel(dialogVideo.type)}{dialogVideo.type ? ' · ' : ''}YouTube
                            </DialogDescription>
                        </DialogHeader>
                        <AspectRatio ratio={16 / 9} className="bg-black">
                            <iframe
                                className="VideoDialogList-content-iframe"
                                width="100%"
                                height="100%"
                                src={embedUrl(dialogVideo.key)}
                                title={dialogVideo.name}
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                                referrerPolicy="strict-origin-when-cross-origin"
                                allowFullScreen
                            />
                        </AspectRatio>
                    </DialogContent>
                )}
            </Dialog>
        </div>
    );
}
