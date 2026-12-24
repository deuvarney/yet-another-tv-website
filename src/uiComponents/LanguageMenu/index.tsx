import { useState } from 'react';
import { Check, ChevronDown, Languages } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { followBrowserLanguage, hasChosenLocale, LOCALES, setLocale, useI18n, type LocaleCode } from '@/i18n';
import './styles.scss';

interface LanguageMenuProps {
    /** 'icon': the round button in the header. 'field': a full-width button that shows the language's name (Settings). */
    variant?: 'icon' | 'field';
}

/** "pt-BR" -> "PT", "zh-Hans" -> "ZH": the small badge on the header button (drawn by CSS, so it is not part of the button's text: its name is "Change language") */
const shortCode = (code: string) => code.split('-')[0].toUpperCase();

/**
 * Picks the site's language. Every language is listed by its own name, so it can be found whatever language the site is in.
 * The menu stays open until the language's messages have loaded, so a failure (offline, language not saved yet) can be shown.
 */
export default function LanguageMenu({ variant = 'icon' }: LanguageMenuProps) {
    const { t, locale } = useI18n();
    const [open, setOpen] = useState(false);
    const [failed, setFailed] = useState(false);
    const current = LOCALES.find((entry) => entry.code === locale) ?? LOCALES[0];

    function choose(action: Promise<void>) {
        setFailed(false);
        action.then(() => setOpen(false), () => setFailed(true));
    }

    return (
        <DropdownMenu open={open} onOpenChange={(next) => { setOpen(next); if (!next) { setFailed(false); } }}>
            <DropdownMenuTrigger asChild>
                {variant === 'icon' ? (
                    // px sizes: the app's 10px root font-size shrinks rem-based Tailwind sizes. Same size and look as the Settings button.
                    <Button variant="outline" title={t('language.change')} aria-label={t('language.change')}
                        data-code={shortCode(current.code)} data-testid="language-button"
                        className="language-button group relative inline-flex m-0 h-[44px] w-[44px] p-0 rounded-[10px] border-primary/45 bg-white/10 text-primary shadow-none hover:bg-white/20 hover:text-primary [&_svg]:w-[24px] [&_svg]:h-[24px]">
                        <Languages aria-hidden="true" className="transition-transform duration-300 ease-out group-hover:scale-110 group-hover:-rotate-6" />
                    </Button>
                ) : (
                    <Button variant="outline" aria-label={`${t('language.label')}: ${current.name}`} className="language-field">
                        <Languages aria-hidden="true" />
                        <span lang={current.code} dir={current.dir}>{current.name}</span>
                        <ChevronDown aria-hidden="true" className="ms-auto" />
                    </Button>
                )}
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="language-menu" collisionPadding={8}>
                <DropdownMenuLabel className="language-menu-title">{t('language.label')}</DropdownMenuLabel>
                <DropdownMenuRadioGroup value={locale} onValueChange={(value) => choose(setLocale(value as LocaleCode))}>
                    {LOCALES.map((entry) => (
                        <DropdownMenuRadioItem key={entry.code} value={entry.code}
                            onSelect={(event) => event.preventDefault() /* stay open until the language has loaded */}
                            className="language-menu-item">
                            {/* The name is in its own language and direction; the row itself keeps the menu's layout */}
                            <span lang={entry.code} dir={entry.dir}>{entry.name}</span>
                        </DropdownMenuRadioItem>
                    ))}
                </DropdownMenuRadioGroup>
                {hasChosenLocale() && (
                    <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem className="language-menu-item" onSelect={(event) => { event.preventDefault(); choose(followBrowserLanguage()); }}>
                            <Check aria-hidden="true" className="invisible" />{t('language.followBrowser')}
                        </DropdownMenuItem>
                    </>
                )}
                {failed && <p role="alert" className="language-menu-error">{t('language.loadFailed')}</p>}
                {/* The "machine-made translations" notice is in Settings; the header menu stays compact */}
                {variant === 'field' && (
                    <>
                        <DropdownMenuSeparator />
                        <p className="language-menu-note">{t('language.machineTranslated')}</p>
                    </>
                )}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
