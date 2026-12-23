import {createSlice} from '@reduxjs/toolkit';

import type { CalmModeSetting } from '@/utils/calmMotion';

export type DemoState = 'idle' | 'loading' | 'ready' | 'unavailable';

export type AppSettingsType = {
    isInitialLoaded: boolean;
    // Demo mode: a bundled snapshot of TMDB data for visitors without an API key
    demoState: DemoState;
    demoGeneratedAt: string;
    // How many pages of each list the snapshot holds
    demoPopularPages: number;
    demoTrendingPages: number;
    apiKey: string;
    isYoutubeEnabled: boolean;
    // Stops animation and auto-moving content. 'auto' follows the device's reduce-motion setting until the visitor chooses
    calmMode: CalmModeSetting;

    // Dev/Experimental Settings
    isHomeFiltersEnabled: boolean;
    isSeasonRatingsEnabled: boolean;
}

const initialState: AppSettingsType = {
    isInitialLoaded: false,
    demoState: 'idle',
    demoGeneratedAt: '',
    demoPopularPages: 0,
    demoTrendingPages: 0,
    apiKey: '',
    isYoutubeEnabled: false,
    calmMode: 'auto',

    isHomeFiltersEnabled: false,
    isSeasonRatingsEnabled: false,
};


const appSettingsSlice = createSlice({
    name: 'appSettings',
    initialState: initialState,
    reducers: {
        setApiKey(state, action: {type: string, payload: string}){
            state.apiKey = action.payload;
        },

        setIsInitiaLStateoaded(state, action:{type: string, payload: boolean}){
            state.isInitialLoaded = action.payload
        },

        setDemoState(state, action: {type: string, payload: {state: DemoState, generatedAt?: string, popularPages?: number, trendingPages?: number}}){
            state.demoState = action.payload.state;
            state.demoGeneratedAt = action.payload.generatedAt ?? state.demoGeneratedAt;
            state.demoPopularPages = action.payload.popularPages ?? state.demoPopularPages;
            state.demoTrendingPages = action.payload.trendingPages ?? state.demoTrendingPages;
        },

        setCalmMode(state, action: {type: string, payload: CalmModeSetting}){
            state.calmMode = action.payload
        },

        setYoutubeEnabled(state, action: {type: string, payload: boolean}){
            state.isYoutubeEnabled = action.payload
        },
        
        setHomeFiltersEnabled(state, action: {type: string, payload: boolean}){
            state.isHomeFiltersEnabled = action.payload
        },

        setSeasonRatingsEnabled(state, action: {type: string, payload: boolean}){
            state.isSeasonRatingsEnabled = action.payload
        }
    },
});

export const {
    setApiKey,
    setIsInitiaLStateoaded,
    setDemoState,
    setCalmMode,
    setYoutubeEnabled,
    setHomeFiltersEnabled,
    setSeasonRatingsEnabled,
} = appSettingsSlice.actions;
export default appSettingsSlice.reducer;


