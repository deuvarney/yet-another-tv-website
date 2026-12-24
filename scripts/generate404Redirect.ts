import fs from 'fs';
import path from 'path';
import { writeSitemap } from './seoFiles';

const defaultDistDir = path.resolve(import.meta.dirname, '../dist');

const generate404Page = (webBasePath: string, distDir = defaultDistDir) => {
    const html404 = `
<!DOCTYPE html>
<html>

<head>
    <meta charset="utf-8">
    <title>Redirecting...</title>
    <script>
        // Redirect to the homepage and let the client router handle loading the page
        // Store the path segments in session storage
        sessionStorage.setItem('redirect', window.location.pathname + window.location.search + window.location.hash);
        // Redirect to the root
        window.location.href = '${webBasePath}/';
    </script>
</head>

<body>
    Redirecting...
</body>

</html>`;

    fs.writeFileSync(path.join(distDir, '404.html'), html404);

    console.log('✅ 404.html has been generated');
}

const updateRedirectInIndexHtml = (webBasePath: string, distDir = defaultDistDir) => {
    // A script that replaces the text [[BasePathPlaceHolder]] with the actual base path in ../dist/index.html
    const indexHtmlPath = path.join(distDir, 'index.html');
    const indexHtml = fs.readFileSync(indexHtmlPath, 'utf-8');
    const modifiedIndexHtml = indexHtml.replaceAll("{{BasePathPlaceHolder}}", webBasePath || '');
    fs.writeFileSync(indexHtmlPath, modifiedIndexHtml);

    console.log('✅ index.html has been modified to handle 404 redirect logic');
}

export function postBuildSteps(env: Record<string, string>, distDir = defaultDistDir) {
    console.log('###postBuildSteps', env);
    // "/repo/" and "/repo" both mean the same base: the redirect adds its own slash
    const webBasePath = (env.VITE_WEB_BASEPATH || '').replace(/\/+$/, '');
    generate404Page(webBasePath, distDir);
    updateRedirectInIndexHtml(webBasePath, distDir);
    // The sitemap needs the site address (VITE_SITE_URL) to write absolute addresses
    if (env.VITE_SITE_URL) { writeSitemap(env.VITE_SITE_URL, webBasePath, distDir); }
}
