import type { MovieDb } from '@/modules/moviedb-promise-main/src/moviedb';

const TTL_MS = 5 * 60 * 1000;

// Callers pass the show id as a number in some places and a string (from the URL) in others
function toCacheKey(params: Parameters<MovieDb['tvInfo']>[0]): string {
    if (typeof params === 'object' && params !== null) {
        return JSON.stringify(Object.entries(params).map(([key, value]) => [key, String(value)]).sort());
    }
    return JSON.stringify([['id', String(params)]]);
}

/**
 * The show, season and episode pages all ask for the same `tv/:id` payload, so navigating between them
 * re-downloads it each time. This wraps `tvInfo` on one client instance with a short-lived promise cache.
 * Failed requests are dropped so a retry actually retries.
 */
export function cacheTvInfo(client: MovieDb): MovieDb {
    const originalTvInfo = client.tvInfo.bind(client);
    const cache = new Map<string, { expires: number; result: ReturnType<MovieDb['tvInfo']> }>();

    client.tvInfo = (params, axiosConfig) => {
        if (axiosConfig) {
            return originalTvInfo(params, axiosConfig);
        }

        const cacheKey = toCacheKey(params);
        const hit = cache.get(cacheKey);
        if (hit && hit.expires > Date.now()) {
            return hit.result;
        }

        const result = originalTvInfo(params);
        cache.set(cacheKey, { expires: Date.now() + TTL_MS, result });
        result.catch(() => cache.delete(cacheKey));
        return result;
    };

    return client;
}
