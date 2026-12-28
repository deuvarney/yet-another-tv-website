#!/usr/bin/env node
/**
 * What is left to translate: the messages that English has and another language does not (they show in English until translated),
 * and the ones another language has that English no longer does (stale).
 *
 *   node scripts/i18nStatus.mjs           counts per language, and the missing keys
 *   node scripts/i18nStatus.mjs --json    { "<language>": { "<missing key>": "<English text>" } }, to translate from
 *
 * Run it before a release; `yarn test:i18n` (the strict check) must then pass.
 */
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const MESSAGES = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'i18n', 'messages');

/** @param english {key: text}  @param others {language: {key: text}} @returns {language: {missing: {key: english text}, stale: [key]}} */
export function messageStatus(english, others) {
    return Object.fromEntries(Object.entries(others).map(([code, messages]) => [code, {
        missing: Object.fromEntries(Object.entries(english).filter(([key]) => !(key in messages))),
        stale: Object.keys(messages).filter((key) => !(key in english)),
    }]));
}

function main() {
    const read = (file) => JSON.parse(readFileSync(path.join(MESSAGES, file), 'utf8'));
    const english = read('en.json');
    const others = Object.fromEntries(readdirSync(MESSAGES).filter((file) => file.endsWith('.json') && file !== 'en.json').sort().map((file) => [file.replace('.json', ''), read(file)]));
    const status = messageStatus(english, others);

    if (process.argv.includes('--json')) {
        console.log(JSON.stringify(Object.fromEntries(Object.entries(status).map(([code, { missing }]) => [code, missing])), null, 2));
        return;
    }
    for (const [code, { missing, stale }] of Object.entries(status)) {
        const keys = Object.keys(missing);
        console.log(`${code}: ${keys.length} missing${stale.length ? `, ${stale.length} stale` : ''}${keys.length ? `\n  ${keys.join('\n  ')}` : ''}${stale.length ? `\n  stale: ${stale.join(', ')}` : ''}`);
    }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) { main(); }
