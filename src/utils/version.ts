/** The site's version: `version` in package.json, put in by vite.config.ts at build time. The unit tests (Node, no Vite define) get 0.0.0. */
export const APP_VERSION: string = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : '0.0.0';
