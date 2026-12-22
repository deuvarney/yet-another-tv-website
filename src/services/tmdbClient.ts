import { getCustomTMDB, MovieDb } from '@/services/theMovieDbApi';
import { cacheTvInfo } from '@/services/cacheTvInfo';

// One client (with its tvInfo cache) per API key, shared by every component that asks for it
const clientsByApiKey = new Map<string, MovieDb>();

export function getTMDBClient(apiKey: string): MovieDb {
    let client = clientsByApiKey.get(apiKey);
    if (!client) {
        client = cacheTvInfo(getCustomTMDB(apiKey));
        clientsByApiKey.set(apiKey, client);
    }
    return client;
}
