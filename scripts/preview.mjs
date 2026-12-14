/**
 * Runs the public preview link on its own, without Claude or VS Code.
 * Double-click "Start Preview.cmd" in the project folder (or run: npm run preview:link).
 *
 * It starts whatever is not already running (database, API, share server, Cloudflare tunnel), checks them every
 * 15 seconds and restarts any that stop. The link is printed here and saved to PREVIEW-LINK.txt.
 * Closing this window stops the link. The computer must stay on and awake for the link to work.
 *
 * Only the public website goes through the link: admin and sign-in are refused (see share.mjs).
 */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, writeFileSync } from 'node:fs';
import { createConnection } from 'node:net';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const at = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url));
const node = process.execPath;
const cloudflared = at('.tools/cloudflared.exe');
const linkFile = at('PREVIEW-LINK.txt');
const time = () => new Date().toLocaleTimeString('en-IN');
const log = (msg) => console.log(`[${time()}] ${msg}`);

const isOpen = (port) => new Promise((done) => {
  const s = createConnection(port, '127.0.0.1').once('connect', () => { s.end(); done(true); }).once('error', () => done(false));
  s.setTimeout(2000, () => { s.destroy(); done(false); });
});
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function waitFor(port, seconds) {
  for (let i = 0; i < seconds; i++) { if (await isOpen(port)) return true; await wait(1000); }
  return false;
}

const children = new Set();
function start(name, args, cwd = root, onLine) {
  const child = spawn(args[0], args.slice(1), { cwd, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
  children.add(child);
  const read = (chunk) => String(chunk).split(/\r?\n/).forEach((line) => { if (line.trim()) onLine?.(line); });
  child.stdout.on('data', read);
  child.stderr.on('data', read);
  child.on('exit', (code) => { children.delete(child); log(`${name} stopped (code ${code}).`); });
  return child;
}

/* ---------- The services ---------- */

const services = [
  { name: 'Database', port: 27018, wait: 300, run: () => start('Database', [node, 'scripts/dev-db.mjs']) },
  { name: 'API', port: 5000, wait: 90, run: () => start('API', [node, at('node_modules/tsx/dist/cli.mjs'), 'src/server.ts'], at('backend'), (l) => /error/i.test(l) && log(`API: ${l}`)) },
  { name: 'Share server', port: 4180, wait: 20, run: () => start('Share server', [node, 'scripts/share.mjs']) },
];

let tunnel = null;
let link = '';
function startTunnel() {
  link = '';
  tunnel = start('Tunnel', [cloudflared, 'tunnel', '--no-autoupdate', '--url', 'http://127.0.0.1:4180'], root, (line) => {
    const found = line.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/);
    if (found && found[0] !== link) {
      link = found[0];
      writeFileSync(linkFile, `Udvexa preview link (works while the "Start Preview" window is open):\n${link}\n\nStarted ${new Date().toString()}\n`);
      console.log(`\n  ==================================================\n   Preview link:  ${link}\n  ==================================================\n   Saved to PREVIEW-LINK.txt. Keep this window open.\n`);
    }
  });
  tunnel.on('exit', () => { tunnel = null; });
}

async function check() {
  for (const s of services) {
    if (await isOpen(s.port)) continue;
    log(`${s.name} is not running. Starting it...`);
    s.run();
    if (!(await waitFor(s.port, s.wait))) log(`${s.name} did not start yet. Will try again shortly.`);
    else log(`${s.name} is ready.`);
  }
  if (!tunnel) { log('Opening the Cloudflare tunnel...'); startTunnel(); }
}

/* ---------- Start ---------- */

console.log('\nUdvexa preview link\n');
if (!existsSync(cloudflared)) {
  console.error('The tunnel program is missing: .tools/cloudflared.exe\nDownload cloudflared-windows-amd64.exe from https://github.com/cloudflare/cloudflared/releases and save it there as cloudflared.exe.');
  process.exit(1);
}
if (!existsSync(at('frontend/dist/index.html'))) {
  log('Building the website first (about a minute)...');
  if (spawnSync('npm', ['run', 'build'], { cwd: root, stdio: 'inherit', shell: true }).status !== 0) process.exit(1);
}

const stopAll = () => { for (const c of children) c.kill(); process.exit(0); };
process.on('SIGINT', stopAll);
process.on('SIGTERM', stopAll);
process.on('SIGHUP', stopAll);

await check();
for (;;) {
  await wait(15_000);
  await check();
}
