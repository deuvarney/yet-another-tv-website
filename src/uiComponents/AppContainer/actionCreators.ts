import { DispatchThunk } from "@/hooks/redux";
import { setApiKey, setDemoState, setHomeFiltersEnabled, setIsInitiaLStateoaded, setSeasonRatingsEnabled, setYoutubeEnabled } from "./reducer";
import { loadDemoMeta } from "@/services/demo/demoData";
import { selectAPIKey, selectDemoState, selectIsYoutubeEnabled, selectIsHomeFiltersEnabled, selectIsSeasonRatingsEnabled } from "./selectors";


enum LOCAL_STORAGE_KEYS {
    TMDB_API_KEY = 'tmdbApiKey',
    IS_YOUTUBE_ENABLED = 'isYoutubeEnabled',
    IS_HOME_FILTERS_ENABLED = 'isHomeFiltersEnabled',
    IS_SEASON_RATINGS_ENABLED = 'isSeasonRatingsEnabled',
}

export const updateAPIKey: DispatchThunk<[string, boolean?]> = ([apiKey, shouldSave = true]) => {
    return (dispatch, getState) => {
        const currentApiKey = selectAPIKey(getState());
        if (apiKey !== currentApiKey) {
            dispatch(setApiKey(apiKey));
            if (shouldSave) {
                localStorage.setItem(LOCAL_STORAGE_KEYS.TMDB_API_KEY, apiKey);
            }
        }
    };
}

export const updateIsYoutubeEnabled: DispatchThunk<[boolean, boolean?]> = ([isEnabled, shouldSave = true]) => {
    return (dispatch, getState) => {
        const isCurrentlyEnabled = selectIsYoutubeEnabled(getState());
        if (isCurrentlyEnabled !== isEnabled) {
            dispatch(setYoutubeEnabled(isEnabled));
            if (shouldSave) {
                localStorage.setItem(LOCAL_STORAGE_KEYS.IS_YOUTUBE_ENABLED, isEnabled ? '1' : '0');
            }
        }
    };
}

export const updateIsHomeFiltersEnabled: DispatchThunk<[boolean, boolean?]> = ([isEnabled, shouldSave = true]) => {
    return (dispatch, getState) => {
        const isCurrentlyEnabled = selectIsHomeFiltersEnabled(getState());
        if (isCurrentlyEnabled !== isEnabled) {
            dispatch(setHomeFiltersEnabled(isEnabled));
            if (shouldSave) {
                localStorage.setItem(LOCAL_STORAGE_KEYS.IS_HOME_FILTERS_ENABLED, isEnabled ? '1' : '0');
            }
        }
    };
}

export const updateIsSeasonRatingsEnabled: DispatchThunk<[boolean, boolean?]> = ([isEnabled, shouldSave = true]) => {
    return (dispatch, getState) => {
        const isCurrentlyEnabled = selectIsSeasonRatingsEnabled(getState());
        if (isCurrentlyEnabled !== isEnabled) {
            dispatch(setSeasonRatingsEnabled(isEnabled));
            if (shouldSave) {
                localStorage.setItem(LOCAL_STORAGE_KEYS.IS_SEASON_RATINGS_ENABLED, isEnabled ? '1' : '0');
            }
        }
    };
}

export const loadApplicationSettings: DispatchThunk = () => {
    return (dispatch/*, getState*/) => {
        // Check if the tmdb API Key is already set in the user's browser and add it to redux state
        const localAPIKey = localStorage.getItem(LOCAL_STORAGE_KEYS.TMDB_API_KEY);
        if (localAPIKey) {
            dispatch(updateAPIKey([localAPIKey]));
        }

        const localIsYoutubeEnabled = localStorage.getItem(LOCAL_STORAGE_KEYS.IS_YOUTUBE_ENABLED);
        if (localIsYoutubeEnabled) {
            dispatch(updateIsYoutubeEnabled([localIsYoutubeEnabled === '1']));
        }

        const localIsHomeFiltersEnabled = localStorage.getItem(LOCAL_STORAGE_KEYS.IS_HOME_FILTERS_ENABLED);
        if (localIsHomeFiltersEnabled) {
            dispatch(updateIsHomeFiltersEnabled([localIsHomeFiltersEnabled === '1']));
        }

        const localIsSeasonRatingsEnabled = localStorage.getItem(LOCAL_STORAGE_KEYS.IS_SEASON_RATINGS_ENABLED);
        if (localIsSeasonRatingsEnabled) {
            dispatch(updateIsSeasonRatingsEnabled([localIsSeasonRatingsEnabled === '1']));
        }

        // Only now do we know whether there is a key, so only now can the app decide between live data and the demo
        dispatch(setIsInitiaLStateoaded(true));
    };
}

/** Without an API key, check whether this deployment ships demo data, and switch the app to demo mode if it does */
export const loadDemoMode: DispatchThunk = () => {
    return (dispatch, getState) => {
        if (selectDemoState(getState()) !== 'idle') { return; }
        dispatch(setDemoState({ state: 'loading' }));
        loadDemoMeta().then((meta) => {
            dispatch(setDemoState(meta ? { state: 'ready', generatedAt: meta.generatedAt, popularPages: meta.popularPages, trendingPages: meta.trendingPages } : { state: 'unavailable' }));
        });
    };
}