import type { I18n, MessageKey } from '@/i18n';

/** TMDB sends these words in English. The ones we know are shown in the site's language, anything else as TMDB wrote it. */
const STATUS: Record<string, MessageKey> = {
    'Returning Series': 'status.returning',
    'Ended': 'status.ended',
    'Canceled': 'status.canceled',
    'In Production': 'status.inProduction',
    'Planned': 'status.planned',
    'Pilot': 'status.pilot',
};

const TYPE: Record<string, MessageKey> = {
    'Scripted': 'showType.scripted',
    'Miniseries': 'showType.miniseries',
    'Reality': 'showType.reality',
    'Documentary': 'showType.documentary',
    'News': 'showType.news',
    'Talk Show': 'showType.talkShow',
    'Video': 'showType.video',
};

export const showStatusLabel = (status: string, t: I18n['t']) => (STATUS[status] ? t(STATUS[status]) : status);
export const showTypeLabel = (type: string, t: I18n['t']) => (TYPE[type] ? t(TYPE[type]) : type);
