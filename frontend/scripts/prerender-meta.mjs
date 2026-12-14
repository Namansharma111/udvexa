/**
 * Runs after the build. Link previews (WhatsApp, Facebook) and some search engines do not run JavaScript, so each
 * page gets its own HTML file with the right title and description. Also writes sitemap.xml.
 * Reads courses and articles from API_URL; without a running API, only the fixed pages are covered.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const site = (process.env.SITE_URL || 'https://www.udvexa.com').replace(/\/$/, '');
const api = process.env.API_URL || (process.env.VITE_API_URL?.startsWith('http') ? process.env.VITE_API_URL : 'http://localhost:5000/api/v1');

const pages = JSON.parse(readFileSync(join(root, 'src/seo/routes.json'), 'utf8'));
const load = async (path) => (await (await fetch(`${api}${path}`, { signal: AbortSignal.timeout(5000) })).json()).data;
try {
  const [categories, courses, blogs] = await Promise.all([load('/categories'), load('/courses?limit=100'), load('/blogs?limit=100')]);
  for (const c of categories) pages[`/courses/${c.slug}`] = { title: `${c.name} | Udvexa`, description: c.tagline, image: c.image };
  for (const c of courses) if (c.category) pages[`/courses/${c.category.slug}/${c.slug}`] = { title: `${c.title} | Udvexa`, description: c.summary, image: c.image };
  for (const b of blogs) pages[`/blog/${b.slug}`] = { title: `${b.title} | Udvexa`, description: b.excerpt, image: b.image };
} catch {
  console.warn(`Could not reach the API at ${api}, so course and article pages were left out of the sitemap.`);
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const template = readFileSync(join(root, 'dist/index.html'), 'utf8');
for (const [path, { title, description, image }] of Object.entries(pages)) {
  const url = site + path;
  const html = template
    .replace(/<title>.*?<\/title>/, () => `<title>${esc(title)}</title>`)
    .replace(/(<meta (?:name="description"|property="og:description") content=")[^"]*/g, (_, a) => a + esc(description))
    .replace(/(<meta property="og:title" content=")[^"]*/, (_, a) => a + esc(title))
    .replace(/(<meta property="og:image" content=")[^"]*/, (_, a) => a + esc(image || `${site}/og.png`))
    .replace('</head>', () => `  <meta property="og:url" content="${esc(url)}" />\n    <link rel="canonical" href="${esc(url)}" />\n  </head>`);
  const file = join(root, 'dist', path, 'index.html');
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
}

const listed = Object.keys(pages).filter((p) => !['/login', '/register'].includes(p));
writeFileSync(join(root, 'dist/sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${listed.map((p) => `  <url><loc>${esc(site + p)}</loc></url>`).join('\n')}\n</urlset>\n`);
console.log(`Wrote ${Object.keys(pages).length} pages and a sitemap of ${listed.length}.`);
