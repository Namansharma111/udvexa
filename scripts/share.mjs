/**
 * Serves the built website on this computer for a temporary share link.
 * Only the public website is reachable: admin, sign-in and accounts are refused here, so no password passes through the link.
 * Run `npm run build` first, and keep the API and database running.
 */
import { request } from 'node:http';
import { fileURLToPath } from 'node:url';
import compression from 'compression';
import express from 'express';

const PORT = 4180;
const dist = fileURLToPath(new URL('../frontend/dist', import.meta.url));

// Everything a visitor can call. Anything not listed is refused.
const READ = /^\/api\/v1\/(categories|courses|faculty|achievements|testimonials|faqs|blogs?|posts|site|site-content)(\/|$)/;
const WRITE = /^\/api\/v1\/(enquiries(\/callback)?|forms\/[a-z0-9-]{1,60})\/?$/;

const app = express();
app.disable('x-powered-by');
app.use(compression());
app.use((_req, res, next) => {
  res.set({ 'X-Robots-Tag': 'noindex, nofollow', 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'strict-origin-when-cross-origin' });
  next();
});
app.use('/api', (req, res) => {
  const path = req.originalUrl.split('?')[0];
  const plain = !/%|\.\.|\/\/|\\/.test(path);
  const allowed = plain && ((req.method === 'GET' && READ.test(path)) || (req.method === 'POST' && WRITE.test(path)));
  if (!allowed) return void res.status(401).json({ success: false, error: { code: 'PREVIEW', message: 'Sign-in is turned off in this preview.' } });
  const headers = { accept: req.headers.accept ?? '*/*' };
  for (const name of ['content-type', 'content-length']) if (req.headers[name]) headers[name] = req.headers[name];
  const upstream = request({ host: 'localhost', port: 5000, path: req.originalUrl, method: req.method, headers }, (r) => {
    res.status(r.statusCode ?? 502);
    for (const name of ['content-type', 'content-length', 'content-disposition']) if (r.headers[name]) res.set(name, r.headers[name]);
    r.pipe(res);
  });
  upstream.on('error', () => { if (!res.headersSent) res.status(502).json({ success: false, error: { code: 'OFFLINE', message: 'The website is offline for a moment.' } }); });
  req.pipe(upstream);
});
app.use('/admin', (_req, res) => res.redirect('/'));
app.use('/assets', express.static(dist + '/assets', { immutable: true, maxAge: '1y', fallthrough: false }));
app.use(express.static(dist, { dotfiles: 'deny', redirect: false }));
app.use((req, res) => {
  // Each prerendered page is its own folder; anything else is handled by the app itself.
  const page = /^\/[a-z0-9/-]*$/.test(req.path) ? `${req.path.replace(/\/+$/, '')}/index.html` : '/index.html';
  res.sendFile(page, { root: dist }, (error) => { if (error && !res.headersSent) res.sendFile('/index.html', { root: dist }); });
});
app.listen(PORT, '127.0.0.1', () => console.log(`Share preview ready at http://127.0.0.1:${PORT}`));
