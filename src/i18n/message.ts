/**
 * A small message format, a subset of ICU MessageFormat (what FormatJS and i18next use), so that translators and tools
 * already know it:
 *
 *   "Settings"                                          plain text
 *   "{count} results for {query}"                       values (numbers are formatted for the language)
 *   "{count, plural, one {# season} other {# seasons}}" plurals; # is the number. Arabic needs zero/one/two/few/many/other,
 *                                                       Japanese only other: the language decides (Intl.PluralRules)
 *   "Read the <link>usage policy</link>"                tags, for the few messages that contain a link or bold text
 *
 * It is a hundred lines instead of a library because that is all the site needs (see "Translations" in the README).
 */

export type Params = Record<string, string | number | undefined>;

export type Node =
    | { type: 'text'; value: string }
    | { type: 'arg'; name: string }
    | { type: 'pound' }
    | { type: 'open' | 'close'; name: string }
    | { type: 'plural'; name: string; branches: Record<string, Node[]> };

const TAG = /<(\/?)([A-Za-z][A-Za-z0-9]*)>/g;

function findClose(source: string, open: number): number {
    let depth = 0;
    for (let i = open; i < source.length; i++) {
        if (source[i] === '{') { depth++; }
        else if (source[i] === '}' && --depth === 0) { return i; }
    }
    throw new Error(`Unclosed "{" in message: ${source}`);
}

function parseText(text: string, insidePlural: boolean, into: Node[]) {
    let last = 0;
    const push = (value: string) => {
        if (!insidePlural) { if (value) { into.push({ type: 'text', value }); } return; }
        value.split(/(#)/).forEach((piece) => { if (piece === '#') { into.push({ type: 'pound' }); } else if (piece) { into.push({ type: 'text', value: piece }); } });
    };
    for (const match of text.matchAll(TAG)) {
        push(text.slice(last, match.index));
        into.push({ type: match[1] ? 'close' : 'open', name: match[2] });
        last = match.index + match[0].length;
    }
    push(text.slice(last));
}

function parseNodes(source: string, insidePlural: boolean): Node[] {
    const nodes: Node[] = [];
    let text = '';
    for (let i = 0; i < source.length; i++) {
        if (source[i] !== '{') { text += source[i]; continue; }
        parseText(text, insidePlural, nodes);
        text = '';
        const close = findClose(source, i);
        nodes.push(parseArgument(source.slice(i + 1, close), source));
        i = close;
    }
    parseText(text, insidePlural, nodes);
    return nodes;
}

function parseArgument(body: string, whole: string): Node {
    const comma = body.indexOf(',');
    if (comma < 0) { return { type: 'arg', name: body.trim() }; }
    const name = body.slice(0, comma).trim();
    const rest = body.slice(comma + 1);
    const second = rest.indexOf(',');
    if (second < 0 || rest.slice(0, second).trim() !== 'plural') { throw new Error(`Only {name} and {name, plural, ...} are supported: ${whole}`); }
    const branches: Record<string, Node[]> = {};
    let options = rest.slice(second + 1);
    for (;;) {
        const match = /^\s*(=\d+|[a-z]+)\s*\{/.exec(options);
        if (!match) { break; }
        const open = match[0].length - 1;
        const close = findClose(options, open);
        branches[match[1]] = parseNodes(options.slice(open + 1, close), true);
        options = options.slice(close + 1);
    }
    if (options.trim() || !('other' in branches)) { throw new Error(`A plural needs an "other" branch and nothing else after its branches: ${whole}`); }
    return { type: 'plural', name, branches };
}

const cache = new Map<string, Node[]>();

export function parseMessage(source: string): Node[] {
    let nodes = cache.get(source);
    if (!nodes) { nodes = parseNodes(source, false); cache.set(source, nodes); }
    return nodes;
}

export type Part = string | { tag: 'open' | 'close'; name: string };

const numberFormats = new Map<string, Intl.NumberFormat>();
const pluralRules = new Map<string, Intl.PluralRules>();

export function formatNumber(value: number, locale: string, options?: Intl.NumberFormatOptions): string {
    if (options) { return new Intl.NumberFormat(locale, options).format(value); }
    let format = numberFormats.get(locale);
    if (!format) { format = new Intl.NumberFormat(locale); numberFormats.set(locale, format); }
    return format.format(value);
}

function pluralCategory(count: number, locale: string): string {
    let rules = pluralRules.get(locale);
    if (!rules) { rules = new Intl.PluralRules(locale); pluralRules.set(locale, rules); }
    return rules.select(count);
}

function render(nodes: Node[], params: Params, locale: string, count: string | undefined, out: Part[]) {
    for (const node of nodes) {
        switch (node.type) {
            case 'text': out.push(node.value); break;
            case 'pound': out.push(count ?? '#'); break;
            case 'open': case 'close': out.push({ tag: node.type, name: node.name }); break;
            case 'arg': {
                const value = params[node.name];
                out.push(!(node.name in params) ? `{${node.name}}` : typeof value === 'number' ? formatNumber(value, locale) : value ?? '');
                break;
            }
            case 'plural': {
                const value = Number(params[node.name]);
                const branch = node.branches[`=${value}`] ?? node.branches[pluralCategory(value, locale)] ?? node.branches.other;
                render(branch, params, locale, formatNumber(value, locale), out);
                break;
            }
        }
    }
}

/** A message as pieces: text, and where its tags open and close */
export function formatParts(source: string, params: Params, locale: string): Part[] {
    const out: Part[] = [];
    render(parseMessage(source), params, locale, undefined, out);
    return out;
}

/** A message as plain text (any tags are dropped, keeping the text between them) */
export function formatMessage(source: string, params: Params = {}, locale = 'en'): string {
    return formatParts(source, params, locale).filter((part): part is string => typeof part === 'string').join('');
}

/** What a message needs, for checking translations against the English: its values, its tags, and each plural's forms */
export function describeMessage(source: string) {
    const values = new Set<string>();
    const tags = new Set<string>();
    const plurals: Record<string, string[]> = {};
    const visit = (nodes: Node[]) => {
        for (const node of nodes) {
            if (node.type === 'arg') { values.add(node.name); }
            else if (node.type === 'open') { tags.add(node.name); }
            else if (node.type === 'plural') {
                values.add(node.name);
                plurals[node.name] = Object.keys(node.branches).sort();
                Object.values(node.branches).forEach(visit);
            }
        }
    };
    visit(parseMessage(source));
    return { values: [...values].sort(), tags: [...tags].sort(), plurals };
}
