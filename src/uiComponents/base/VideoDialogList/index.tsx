import { useMemo, useState } from "react";
import { Play } from "lucide-react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { AspectRatio } from "@/components/ui/aspect-ratio";
import { Button } from "@/components/ui/button";
import { Video } from "@/modules/moviedb-promise-main/dist";

import './styles.scss';

interface VideoDialogListProps {
    videos: Video[];
}

// Most interesting first: a trailer beats a recap
const TYPE_ORDER = ['Trailer', 'Teaser', 'Clip', 'Featurette', 'Behind the Scenes', 'Bloopers'];
const INITIAL_VISIBLE = 6;

function typeRank(type: Video['type']) {
    const rank = TYPE_ORDER.indexOf(type ?? '');
    return rank === -1 ? TYPE_ORDER.length : rank;
}

/**
 * Playable videos from TMDB: English YouTube videos only (TMDB also lists Vimeo, which can't be embedded the same way),
 * de-duplicated by video key and ordered trailers first.
 */
function getPlayableVideos(videos: Video[]) {
    const byKey = new Map<string, Video>();
    for (const video of videos || []) {
        if (video.key && video.site === 'YouTube' && video.iso_639_1 === 'en' && !byKey.has(video.key)) {
            byKey.set(video.key, video);
        }
    }
    // Array.prototype.sort is stable, so TMDB's own order is kept within a type
    return Array.from(byKey.values()).sort((a, b) => typeRank(a.type) - typeRank(b.type));
}

/**
 * A grid of video thumbnails. Nothing is loaded from YouTube's player until a video is opened: the cards only use a
 * still image, and the embed (which talks to YouTube/Google ad and streaming hosts) is mounted inside the dialog when it opens.
 */
export default function VideoDialogList(props: VideoDialogListProps) {
    const videos = useMemo(() => getPlayableVideos(props.videos), [props.videos]);
    const [showAll, setShowAll] = useState(false);
    const visibleVideos = showAll ? videos : videos.slice(0, INITIAL_VISIBLE);
    const hiddenCount = videos.length - visibleVideos.length;

    if (!videos.length) { return null; }

    return (
        <div className="VideoDialogList-cont">
            <div className="VideoDialogList-grid">
                {visibleVideos.map((video, idx) => (
                    <Dialog key={video.key}>
                        <DialogTrigger
                            className="VideoDialogList-card"
                            data-featured={idx === 0 && videos.length > 1 ? 'true' : undefined}
                            style={{ '--i': idx } as React.CSSProperties}
                            aria-label={`Play ${video.type ? video.type + ': ' : ''}${video.name}`}
                        >
                            <span className="VideoDialogList-thumb">
                                <img
                                    // hqdefault is 4:3 with letterbox bars; cropping it to 16:9 leaves exactly the picture
                                    src={`https://i.ytimg.com/vi/${video.key}/hqdefault.jpg`}
                                    alt=""
                                    loading="lazy"
                                    decoding="async"
                                />
                                <span className="VideoDialogList-play" aria-hidden="true"><Play /></span>
                                {!!video.type && <span className="VideoDialogList-badge">{video.type}</span>}
                            </span>
                            <span className="VideoDialogList-card-title">{video.name}</span>
                        </DialogTrigger>
                        <DialogContent className="w-[94vw] max-w-[min(1100px,94vw)] gap-0 overflow-hidden rounded-2xl border-white/10 bg-[#12141b] p-0">
                            <DialogHeader className="px-[20px] pt-[18px] pb-[14px] pr-[56px]">
                                <DialogTitle className="text-[22px] leading-snug">{video.name}</DialogTitle>
                                <DialogDescription className="text-[15px]">
                                    {video.type}{video.type ? ' · ' : ''}YouTube
                                </DialogDescription>
                            </DialogHeader>
                            <AspectRatio ratio={16 / 9} className="bg-black">
                                <iframe
                                    className="VideoDialogList-content-iframe"
                                    width="100%"
                                    height="100%"
                                    // youtube-nocookie: no tracking cookies until the viewer plays; rel=0: only suggest videos from the same channel
                                    src={`https://www.youtube-nocookie.com/embed/${video.key}?autoplay=1&rel=0`}
                                    title={video.name}
                                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                                    referrerPolicy="strict-origin-when-cross-origin"
                                    allowFullScreen
                                />
                            </AspectRatio>
                        </DialogContent>
                    </Dialog>
                ))}
            </div>
            {hiddenCount > 0 && (
                <div className="VideoDialogList-more">
                    <Button variant="secondary" className="h-[40px] px-[24px] text-[15px]" onClick={() => setShowAll(true)}>
                        Show {hiddenCount} more video{hiddenCount === 1 ? '' : 's'}
                    </Button>
                </div>
            )}
        </div>
    );
}
