import { useMemo } from 'react';
import { useAppSelector } from './redux';
import { MovieDb, getTVGenreMapping } from '@/services/theMovieDbApi';
import { getTMDBClient } from '@/services/tmdbClient';
import { GenresResponse } from '@/modules/moviedb-promise-main/src';
import { selectAPIKey, selectIsDemoMode } from '@/uiComponents/AppContainer/selectors';
import { getDemoClient } from '@/services/demo/demoClient';

interface UtilFns {
    getTVGenreMapping: () => Promise<GenresResponse> | Promise<object>;
}

// TODO: Set this to queue incomming calls while waiting for api key to be resolved. Waiting for it to resolve in the code base is a bad idea especially spread across many files

const useTheMovieDB = (): [MovieDb | null, UtilFns] => {
    const apiKey = useAppSelector(selectAPIKey);
    const isDemoMode = useAppSelector(selectIsDemoMode);

    // Derived from the key (and cached per key), so the client is available on the first render and
    // is dropped as soon as the key is removed
    // With no key, the demo snapshot stands in (when this deployment has one)
    const client = useMemo(() => (apiKey ? getTMDBClient(apiKey) : isDemoMode ? getDemoClient() : null), [apiKey, isDemoMode]);

    const utilFns: UtilFns = {
        getTVGenreMapping: () => {
            if (client) { return getTVGenreMapping(client) }
            return Promise.resolve({});
        }
    }

    return [client, { ...utilFns }];
};

export default useTheMovieDB;