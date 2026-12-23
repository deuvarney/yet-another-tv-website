/// <reference types="node" />
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { MovieDb } from '@/modules/moviedb-promise-main/src/moviedb';

/**
 * The live site talks to TMDB through the vendored moviedb-promise client (and the axios inside it). Demo mode never uses
 * it, so the browser tests can't see it: this drives the same client against a small local server instead. It is what
 * tells us a dependency update (axios, lodash, promise-throttle) did not break real-key mode.
 */

interface Seen { path: string; query: URLSearchParams }
let server: http.Server;
let baseUrl: string;
let seen: Seen[];
let respond: (path: string) => { status: number; body: unknown };

beforeAll(async () => {
    server = http.createServer((request, response) => {
        const url = new URL(request.url ?? '/', 'http://localhost');
        seen.push({ path: url.pathname, query: url.searchParams });
        const { status, body } = respond(url.pathname);
        response.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(body));
    });
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}/3/`;
});
afterAll(() => new Promise<void>((resolve) => server.close(() => resolve())));
beforeEach(() => { seen = []; respond = () => ({ status: 200, body: {} }); });

describe('TMDB client', () => {
    it('asks for a list page with the key, language and page number, and returns the JSON', async () => {
        respond = () => ({ status: 200, body: { page: 2, results: [{ id: 1, name: 'A' }] } });
        const result = await new MovieDb('KEY123', baseUrl).tvPopular({ page: 2, language: 'en-US' });
        expect(result).toEqual({ page: 2, results: [{ id: 1, name: 'A' }] });
        expect(seen).toHaveLength(1);
        expect(seen[0].path).toBe('/3/tv/popular');
        expect(Object.fromEntries(seen[0].query)).toEqual({ api_key: 'KEY123', page: '2', language: 'en-US' });
    });

    it('puts the id in the path and not in the query', async () => {
        respond = () => ({ status: 200, body: { id: 1399 } });
        await new MovieDb('KEY123', baseUrl).tvInfo({ id: 1399, language: 'en-US' });
        expect(seen[0].path).toBe('/3/tv/1399');
        expect(seen[0].query.has('id')).toBe(false);
        expect(seen[0].query.get('api_key')).toBe('KEY123');
    });

    it('handles a season request and a search', async () => {
        const api = new MovieDb('KEY123', baseUrl);
        await api.seasonInfo({ id: 7, season_number: 2, append_to_response: 'videos' });
        await api.searchTv({ query: 'the bear', page: 1 });
        expect(seen[0].path).toBe('/3/tv/7/season/2');
        expect(seen[0].query.get('append_to_response')).toBe('videos');
        expect(seen[1].path).toBe('/3/search/tv');
        expect(seen[1].query.get('query')).toBe('the bear');
    });

    it('rejects with the HTTP status when TMDB refuses (a wrong key)', async () => {
        respond = () => ({ status: 401, body: { status_code: 7, status_message: 'Invalid API key' } });
        await expect(new MovieDb('BAD', baseUrl).tvPopular()).rejects.toMatchObject({ response: { status: 401, data: { status_code: 7 } } });
    });

    it('rejects when the server cannot be reached', async () => {
        await expect(new MovieDb('KEY', 'http://127.0.0.1:1/3/').tvPopular()).rejects.toBeDefined();
    });

    it('sends many requests without losing any (the client throttles them)', async () => {
        const api = new MovieDb('KEY123', baseUrl, 1000);
        await Promise.all(Array.from({ length: 12 }, (_, page) => api.tvPopular({ page: page + 1 })));
        expect(seen.map((s) => s.query.get('page')).sort()).toEqual(Array.from({ length: 12 }, (_, i) => String(i + 1)).sort());
    });
});
