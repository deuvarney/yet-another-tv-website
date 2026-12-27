import { describe, expect, it } from 'vitest';
import reducer, { setApiKey, setDemoState, setHomeFiltersEnabled, setYoutubeEnabled } from './reducer';

describe('app settings', () => {
    it('start with the optional extras off, except the home filters', () => {
        const state = reducer(undefined, { type: '@@init' });
        expect(state).toMatchObject({ apiKey: '', demoState: 'idle', isYoutubeEnabled: false, isHomeFiltersEnabled: true, isSeasonRatingsEnabled: false });
    });
    it('keep what the demo snapshot told us when only the state changes', () => {
        let state = reducer(undefined, setDemoState({ state: 'ready', generatedAt: '2026-12-01', popularPages: 8, trendingPages: 4 }));
        state = reducer(state, setDemoState({ state: 'unavailable' }));
        expect(state).toMatchObject({ demoState: 'unavailable', demoGeneratedAt: '2026-12-01', demoPopularPages: 8, demoTrendingPages: 4 });
    });
    it('store the key and the toggles', () => {
        let state = reducer(undefined, setApiKey('abc'));
        state = reducer(state, setYoutubeEnabled(true));
        state = reducer(state, setHomeFiltersEnabled(false));
        expect(state).toMatchObject({ apiKey: 'abc', isYoutubeEnabled: true, isHomeFiltersEnabled: false });
    });
});
