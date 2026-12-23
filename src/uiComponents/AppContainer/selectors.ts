import {createSelector} from 'reselect';
import {RootState} from '@/store/configureStore';

const appSettings = (state: RootState) => state.appSettings;

export const selectAPIKey = createSelector(
    appSettings,
    (appState) => {
        return appState.apiKey;
    }
)

export const selectIsInitialStateLoaded = createSelector(
    appSettings,
    (appState) => {
        return appState.isInitialLoaded;
    }
)

export const selectIsHomeFiltersEnabled = createSelector(
    appSettings,
    (appState) => {
        return appState.isHomeFiltersEnabled;
    }
)

export const selectIsYoutubeEnabled = createSelector(
    appSettings,
    (appState) => {
        return appState.isYoutubeEnabled;
    }
)

export const selectDemoState = createSelector(
    appSettings,
    (appState) => appState.demoState
)

export const selectDemoGeneratedAt = createSelector(
    appSettings,
    (appState) => appState.demoGeneratedAt
)

/** Visitors without an API key browse the bundled demo snapshot (when this deployment has one) */
export const selectIsDemoMode = createSelector(
    appSettings,
    (appState) => !appState.apiKey && appState.demoState === 'ready'
)

export const selectDemoListPages = createSelector(
    appSettings,
    (appState) => ({ popular: appState.demoPopularPages, trending: appState.demoTrendingPages })
)

export const selectIsSeasonRatingsEnabled = createSelector(
    appSettings,
    (appState) => {
        return appState.isSeasonRatingsEnabled;
    }
)

export const selectCalmMode = createSelector(
    appSettings,
    (appState) => appState.calmMode
)
