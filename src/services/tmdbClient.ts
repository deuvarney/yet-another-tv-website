import { getCustomTMDB, MovieDb } from '@/services/theMovieDbApi';
import { cacheTvInfo } from '@/services/cacheTvInfo';
import { TMDB_ENGLISH, withContentLanguage } from '@/services/tmdbLanguage';

// One client (and request queue) per API key, shared by every component that asks for it
const clientsByApiKey = new Map<string, MovieDb>();
// ...and, on top of it, one view per language (each with its own short tvInfo cache, so one language never answers for another)
const viewsByApiKeyAndLanguage = new Map<string, MovieDb>();

export function getTMDBClient(apiKey: string, language: string = TMDB_ENGLISH): MovieDb {
    const viewKey = `${language}|${apiKey}`;
    let view = viewsByApiKeyAndLanguage.get(viewKey);
    if (!view) {
        let client = clientsByApiKey.get(apiKey);
        if (!client) {
            client = getCustomTMDB(apiKey);
            clientsByApiKey.set(apiKey, client);
        }
        view = cacheTvInfo(withContentLanguage(client, language));
        viewsByApiKeyAndLanguage.set(viewKey, view);
    }
    return view;
}
