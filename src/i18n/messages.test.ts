import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import en from './messages/en.json';
import { loaders } from './loaders';
import { LOCALES } from './locales';
import { describeMessage } from './message';

/**
 * Keeps the translations honest. Two levels:
 *
 * - `yarn test` (CI, every day): English is the source and the fallback, so another language may lack a message (the site shows the
 *   English text). What a language does have must be right: it parses, is not empty, and has the values, tags and plural forms of
 *   English (a stale one would break the page: delete it, and English is used, or update it). Text left in the code instead of the
 *   messages, and English messages nothing uses, fail as always.
 * - `yarn test:i18n` (`I18N_STRICT=1`, right before a release): every language must have exactly the English keys, in the same order,
 *   and no sentence may still be English. `yarn i18n:missing` lists what is left to translate.
 */
const STRICT = process.env.I18N_STRICT === '1';
const SRC = path.resolve(import.meta.dirname, '..');
const english = en as Record<string, string>;
const OTHER_LOCALES = LOCALES.filter((locale) => locale.code !== 'en');

async function load(code: string): Promise<Record<string, string>> {
    return (await loaders[code as keyof typeof loaders]()).default;
}

describe(STRICT ? 'every language has exactly the English messages (release check)' : 'what the languages have is right (a missing message falls back to English)', () => {
    it('has a loader and a locale entry for every message file', () => {
        const files = fs.readdirSync(path.join(import.meta.dirname, 'messages')).filter((file) => file.endsWith('.json')).map((file) => file.replace('.json', '')).sort();
        expect(files).toEqual(LOCALES.map((locale) => locale.code).sort());
        expect(Object.keys(loaders).sort()).toEqual(OTHER_LOCALES.map((locale) => locale.code).sort());
    });

    it('English messages all parse', () => {
        for (const [key, message] of Object.entries(english)) {
            expect(() => describeMessage(message), key).not.toThrow();
        }
    });

    describe.each(OTHER_LOCALES.map((locale) => locale.code))('%s', (code) => {
        it.runIf(STRICT)('has the same keys as English, in the same order', async () => {
            const messages = await load(code);
            const missing = Object.keys(english).filter((key) => !(key in messages));
            const extra = Object.keys(messages).filter((key) => !(key in english));
            expect({ missing, extra }).toEqual({ missing: [], extra: [] });
            expect(Object.keys(messages)).toEqual(Object.keys(english));
        });

        it('has no empty messages (an empty one would show nothing instead of falling back to English)', async () => {
            const messages = await load(code);
            const empty = Object.entries(messages).filter(([, message]) => typeof message !== 'string' || !message.trim()).map(([key]) => key);
            expect(empty).toEqual([]);
        });

        it.runIf(STRICT)('has none still left in English by mistake', async () => {
            const messages = await load(code);
            // Brand names, symbols and numbers can legitimately be the same; sentences cannot
            const untranslated = Object.entries(messages).filter(([key, message]) => message === english[key] && /\p{L}{3,}/u.test(message.replace(/\{[^}]*\}|<\/?\w+>|YATW/g, '')) && /\s/.test(message) && message.length > 24).map(([key]) => key);
            expect(untranslated, 'still the English text').toEqual([]);
        });

        it('uses the same values and tags as English, and the plural forms the language needs', async () => {
            const messages = await load(code);
            const rules = new Intl.PluralRules(code).resolvedOptions().pluralCategories;
            // "many" only applies to numbers of a million or more in Spanish, French and Portuguese, which nothing here shows; the
            // site uses "other" for them
            const required = rules.filter((category) => category !== 'many' || !/^(es|fr|pt)/.test(code));
            const problems: string[] = [];
            for (const [key, source] of Object.entries(english)) {
                // Not translated yet: English is shown (the release check, above, is where that is not allowed)
                if (!STRICT && !(key in messages)) { continue; }
                const wanted = describeMessage(source);
                let actual;
                try { actual = describeMessage(messages[key] ?? ''); } catch (error) { problems.push(`${key}: ${(error as Error).message}`); continue; }
                if (wanted.values.join() !== actual.values.join()) { problems.push(`${key}: values {${actual.values}} should be {${wanted.values}}`); }
                if (wanted.tags.join() !== actual.tags.join()) { problems.push(`${key}: tags <${actual.tags}> should be <${wanted.tags}>`); }
                for (const name of Object.keys(wanted.plurals)) {
                    const forms = actual.plurals[name] ?? [];
                    const missing = required.filter((category) => !forms.includes(category));
                    const unknown = forms.filter((category) => !rules.includes(category as Intl.LDMLPluralRule) && !category.startsWith('='));
                    if (missing.length || unknown.length) { problems.push(`${key}: plural {${name}} needs [${required}], has [${forms}]`); }
                }
                for (const name of Object.keys(actual.plurals)) {
                    if (!(name in wanted.plurals)) { problems.push(`${key}: has a plural {${name}} that English does not`); }
                }
            }
            expect(problems).toEqual([]);
        });
    });
});

// Stories (*.stories.tsx) are examples for developers with made-up sample text, not text visitors read
function sourceFiles(directory: string): string[] {
    return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(directory, entry.name);
        if (entry.isDirectory()) { return entry.name === 'modules' || entry.name === 'messages' ? [] : sourceFiles(full); }
        return /\.(ts|tsx)$/.test(entry.name) && !/\.(test|stories)\.tsx?$/.test(entry.name) && !entry.name.endsWith('.d.ts') && !full.includes(`${path.sep}sw${path.sep}`) && entry.name !== 'sw.ts' ? [full] : [];
    });
}

function parse(file: string) {
    return ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
}

const KEY = /^[a-z][A-Za-z0-9]*(\.[A-Za-z0-9]+)+$/;

describe('the messages and the code agree', () => {
    it('has no message that nothing uses', () => {
        const literals = new Set<string>();
        const prefixes = new Set<string>();
        for (const file of sourceFiles(SRC)) {
            const visit = (node: ts.Node) => {
                if ((ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) && KEY.test(node.text)) { literals.add(node.text); }
                // `genre.${id}`: every message that starts that way counts as used
                if (ts.isTemplateExpression(node) && /\.$/.test(node.head.text)) { prefixes.add(node.head.text); }
                ts.forEachChild(node, visit);
            };
            visit(parse(file));
        }
        const unused = Object.keys(english).filter((key) => !literals.has(key) && ![...prefixes].some((prefix) => key.startsWith(prefix)));
        expect(unused, 'messages in en.json that no code uses (delete them, or use them)').toEqual([]);
    });

    // Text that a person reads must come from the messages. This looks for the usual ways of leaving it in the code: text between
    // tags, and the text attributes that screen readers and tooltips use.
    it('has no user-visible text left in the code', () => {
        const TEXT_ATTRIBUTES = new Set(['aria-label', 'aria-description', 'aria-roledescription', 'alt', 'title', 'placeholder', 'label', 'header']);
        const ALLOWED = new Set(['TMDB', 'YATW', 'YouTube', 'themoviedb.org']);
        const found: string[] = [];
        for (const file of sourceFiles(SRC)) {
            if (!file.endsWith('.tsx')) { continue; }
            const source = parse(file);
            const report = (node: ts.Node, text: string) => {
                const { line } = source.getLineAndCharacterOfPosition(node.getStart());
                found.push(`${path.relative(SRC, file)}:${line + 1}  ${JSON.stringify(text.trim().slice(0, 50))}`);
            };
            const hasLetters = (text: string) => /\p{L}/u.test(text.replace(/&\w+;/g, '')) && !ALLOWED.has(text.trim());
            const visit = (node: ts.Node) => {
                if (ts.isJsxText(node) && hasLetters(node.text)) { report(node, node.text); }
                if (ts.isJsxAttribute(node) && ts.isIdentifier(node.name) && TEXT_ATTRIBUTES.has(node.name.text) && node.initializer) {
                    const value = ts.isStringLiteral(node.initializer) ? node.initializer : ts.isJsxExpression(node.initializer) && node.initializer.expression && (ts.isStringLiteral(node.initializer.expression) || ts.isNoSubstitutionTemplateLiteral(node.initializer.expression)) ? node.initializer.expression : undefined;
                    if (value && hasLetters(value.text)) { report(node, value.text); }
                }
                if (ts.isJsxExpression(node) && node.expression && (ts.isStringLiteral(node.expression) || ts.isNoSubstitutionTemplateLiteral(node.expression)) && ts.isJsxElement(node.parent) && hasLetters(node.expression.text)) { report(node, node.expression.text); }
                ts.forEachChild(node, visit);
            };
            visit(source);
        }
        expect(found, 'text in the code that should be a message in src/i18n/messages/en.json').toEqual([]);
    });
});
