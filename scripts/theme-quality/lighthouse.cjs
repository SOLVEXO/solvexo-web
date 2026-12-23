/**
 * Lighthouse per native theme (Phase 2).
 *
 * The storefront reads its theme from the API, so to measure every theme with the same store a small local
 * proxy sits between the built app and the real public API and rewrites `themeDefinitionId`.
 *
 *   1. build:   VITE_API_URL=http://localhost:4411 npx vite build --outDir dist-lh
 *   2. serve:   npx vite preview --outDir dist-lh --port 5211 --host   (separate terminal)
 *   3. run:     node scripts/theme-quality/lighthouse.cjs --base http://pawsy.localhost:5211 [--themes a,b] [--pages home,collection] [--out dir]
 *
 * Needs Chrome (CHROME_PATH or a normal install). Mobile emulation + Lighthouse default throttling.
 * Output: lighthouse.json + LIGHTHOUSE.md. Exit 1 when a category is under its minimum (see MIN).
 */
const fs = require('fs');
const path = require('path');
const http = require('http');
const https = require('https');

const argv = process.argv.slice(2);
const opt = (n, d) => { const i = argv.indexOf('--' + n); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : d; };
const BASE = (opt('base', '') || '').replace(/\/$/, '');
if (!BASE) { console.error('Missing --base http://<store-slug>.localhost:<port>'); process.exit(2); }
const API = opt('api', 'https://api.solvexo.store');
const PROXY_PORT = Number(opt('proxy-port', '4411'));
const OUT = path.resolve(opt('out', path.join(__dirname, 'out-lh')));
const ALL = ['theme-03-fashion', 'theme-04-tech', 'theme-05-ledup', 'theme-06-freshcart', 'theme-07-gravity', 'theme-08-service'];
const THEMES = opt('themes', ALL.join(',')).split(',');
const PAGES = opt('pages', 'home,collection').split(',');
const MIN = { performance: 0.5, accessibility: 0.9, 'best-practices': 0.8, seo: 0.8 };

let currentTheme = ALL[0];

function rewrite(node) {
  if (Array.isArray(node)) return node.forEach(rewrite);
  if (node && typeof node === 'object') {
    for (const k of Object.keys(node)) {
      if (k === 'themeDefinitionId' && node[k]) node[k] = currentTheme; else rewrite(node[k]);
    }
  }
}

function startProxy() {
  const target = new URL(API);
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const cors = { 'access-control-allow-origin': req.headers.origin || '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'access-control-allow-credentials': 'true' };
      if (req.method === 'OPTIONS') { res.writeHead(204, cors); return res.end(); }
      const headers = { ...req.headers, host: target.host };
      delete headers['accept-encoding'];
      const up = https.request({ host: target.hostname, path: req.url, method: req.method, headers }, (ur) => {
        const chunks = [];
        ur.on('data', (c) => chunks.push(c));
        ur.on('end', () => {
          let body = Buffer.concat(chunks);
          const h = { ...ur.headers, ...cors };
          delete h['content-length']; delete h['content-encoding']; delete h['transfer-encoding'];
          if (String(h['content-type'] || '').includes('json')) {
            try {
              const json = JSON.parse(body.toString('utf8'));
              if (/\/api\/store\/public\/bootstrap/.test(req.url) && json && json.data) {
                if (!json.data.theme) json.data.theme = { themeDefinitionId: currentTheme };
                if (json.data.store) json.data.store.wholesaleOnly = false;
              }
              rewrite(json);
              body = Buffer.from(JSON.stringify(json));
            } catch { /* leave body as is */ }
          }
          res.writeHead(ur.statusCode || 200, h);
          res.end(body);
        });
      });
      up.on('error', () => { res.writeHead(502, cors); res.end(); });
      req.pipe(up);
    });
    srv.listen(PROXY_PORT, () => resolve(srv));
  });
}

async function findPaths() {
  // First collection link the API knows about for this store: read from the public collections list.
  const host = new URL(BASE).hostname.split('.')[0];
  const get = (u) => new Promise((ok) => https.get(u, (r) => { const c = []; r.on('data', (d) => c.push(d)); r.on('end', () => { try { ok(JSON.parse(Buffer.concat(c).toString())); } catch { ok(null); } }); }).on('error', () => ok(null)));
  const boot = await get(`${API}/api/store/public/bootstrap?slug=${host}`);
  const storeId = boot && boot.data && boot.data.store && (boot.data.store.storeId || boot.data.store._id);
  let collection = '/collections';
  if (storeId) {
    const cols = await get(`${API}/api/public/collections/${storeId}`);
    const list = (cols && (cols.data || cols.collections || cols)) || [];
    const first = Array.isArray(list) ? list[0] : null;
    if (first && (first._id || first.slug)) collection = `/collections/${first.slug || first._id}`;
  }
  return { home: '/', collection };
}

(async () => {
  const lighthouse = (await import('lighthouse')).default;
  const chromeLauncher = await import('chrome-launcher');
  fs.mkdirSync(OUT, { recursive: true });
  const proxy = await startProxy();
  const paths = await findPaths();
  const chrome = await chromeLauncher.launch({
    chromePath: process.env.CHROME_PATH || undefined,
    chromeFlags: ['--headless=new', '--no-sandbox', '--disable-gpu', '--host-resolver-rules=MAP *.localhost 127.0.0.1'],
  });
  const results = [];
  try {
    for (const themeId of THEMES) {
      currentTheme = themeId;
      for (const key of PAGES) {
        const url = BASE + (paths[key] || '/');
        process.stdout.write(`${themeId} ${key} ... `);
        let row = { theme: themeId, page: key, url };
        try {
          const run = await lighthouse(url, { port: chrome.port, output: 'json', logLevel: 'error', onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'] });
          const lhr = run.lhr;
          if (argv.includes('--dump')) {
            const pick = (id) => lhr.audits[id] && lhr.audits[id].details && lhr.audits[id].details.items;
            fs.writeFileSync(path.join(OUT, `shifts-${themeId}-${key}.json`), JSON.stringify({ shifts: pick('layout-shifts'), elements: pick('layout-shift-elements'), lcp: pick('largest-contentful-paint-element'), lcpPhases: pick('lcp-breakdown-insight') || (lhr.audits['lcp-breakdown-insight']&&lhr.audits['lcp-breakdown-insight'].details), big: pick('total-byte-weight'), blocking: pick('render-blocking-resources') || pick('render-blocking-insight'), unused: pick('unused-javascript') }, null, 2));
          }
          const score = (c) => Math.round((lhr.categories[c].score || 0) * 100);
          const a = (id) => lhr.audits[id] && lhr.audits[id].numericValue;
          row = { ...row, performance: score('performance'), accessibility: score('accessibility'), bestPractices: score('best-practices'), seo: score('seo'), lcpMs: Math.round(a('largest-contentful-paint') || 0), cls: Number((a('cumulative-layout-shift') || 0).toFixed(3)), tbtMs: Math.round(a('total-blocking-time') || 0), fcpMs: Math.round(a('first-contentful-paint') || 0), transferKb: Math.round((a('total-byte-weight') || 0) / 1024) };
          row.fail = row.performance < MIN.performance * 100 || row.accessibility < MIN.accessibility * 100 || row.bestPractices < MIN['best-practices'] * 100 || row.seo < MIN.seo * 100;
          console.log(`perf ${row.performance} a11y ${row.accessibility} bp ${row.bestPractices} seo ${row.seo} LCP ${row.lcpMs}ms CLS ${row.cls}`);
        } catch (e) {
          row.error = String(e && e.message || e).slice(0, 200); row.fail = true;
          console.log('ERROR ' + row.error);
        }
        results.push(row);
      }
    }
  } finally {
    try { await chrome.kill(); } catch { /* already gone */ }
    proxy.close();
  }
  fs.writeFileSync(path.join(OUT, 'lighthouse.json'), JSON.stringify(results, null, 2));
  const lines = ['# Lighthouse per theme', '', `${new Date().toISOString()} - base ${BASE} - mobile emulation, default throttling`, `Minimums: performance ${MIN.performance * 100}, accessibility ${MIN.accessibility * 100}, best practices ${MIN['best-practices'] * 100}, seo ${MIN.seo * 100}`, '', '| Theme | Page | Perf | A11y | BP | SEO | LCP ms | CLS | TBT ms | KB |', '|---|---|---|---|---|---|---|---|---|---|'];
  for (const r of results) lines.push(r.error ? `| ${r.theme} | ${r.page} | error: ${r.error} |||||||` : `| ${r.theme} | ${r.page} | ${r.performance} | ${r.accessibility} | ${r.bestPractices} | ${r.seo} | ${r.lcpMs} | ${r.cls} | ${r.tbtMs} | ${r.transferKb} |`);
  fs.writeFileSync(path.join(OUT, 'LIGHTHOUSE.md'), lines.join('\n') + '\n');
  console.log('Report: ' + path.join(OUT, 'LIGHTHOUSE.md'));
  process.exit(results.some((r) => r.fail) ? 1 : 0);
})();
