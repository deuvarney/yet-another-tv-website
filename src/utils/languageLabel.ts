const names = new Map<string, Intl.DisplayNames | null>();

/** "en" -> "English" (or "inglés", "英语"...): a language's name in the site's language, with a capital letter. TMDB gives codes. */
export function languageLabel(code: string, locale: string): string {
    if (!code) { return code; }
    let display = names.get(locale);
    if (display === undefined) {
        try { display = new Intl.DisplayNames(locale, { type: 'language' }); } catch { display = null; }
        names.set(locale, display);
    }
    try {
        const name = display?.of(code) || code;
        return name.charAt(0).toLocaleUpperCase(locale) + name.slice(1);
    } catch {
        return code;
    }
}
