/**
 * "Calm mode" stops animation and auto-moving content. The visitor's own choice wins; until they make one the site follows
 * what their device asks for (the "reduce motion" setting), so nobody has to find the switch to get a calm site.
 */
export type CalmModeSetting = 'auto' | 'on' | 'off';

export function isCalmMotion(setting: CalmModeSetting, deviceAsksForReducedMotion: boolean): boolean {
    return setting === 'auto' ? deviceAsksForReducedMotion : setting === 'on';
}

/** What is saved for the setting ('1' = on, '0' = off); anything else means the visitor never chose */
export function parseCalmModeSetting(stored: string | null): CalmModeSetting {
    return stored === '1' ? 'on' : stored === '0' ? 'off' : 'auto';
}
