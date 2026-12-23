#!/usr/bin/env node
/**
 * Theme quality gate (Phase 2). For every native theme and a fixed set of storefront pages it opens the page at
 * three widths in real Chrome and records: console/page errors, failed requests, horizontal overflow, axe
 * accessibility violations (serious + critical, incl. colour contrast), broken internal links, LCP and CLS, and a
 * screenshot. It writes report.json + REPORT.md and exits 1 when a rule below is broken.
 *
 *   node scripts/theme-quality/run.cjs --base http://<store-slug>.localhost:5199 [--themes a,b] [--pages home,product] [--widths 1440,820,390]
 *        [--out <dir>] [--api https://api.solvexo.store] [--no-shots] [--strict]
 *
 * --base must be a store host served by a running Vite (dev or `vite preview` of a production build). Performance
 * numbers are only meaningful against a production build. Store data comes from the public API (read-only GETs); the
 * theme is switched in the browser by rewriting `themeDefinitionId` in the API answers, nothing is written anywhere.
 * Rules: see RULES below (an a11y "serious/critical" finding, a console/page error, sideways scroll, a broken
 * internal link and a failed first-party request all fail the gate; LCP/CLS only warn unless --strict).
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const argv = process.argv.slice(2);
const opt = (name, def) => { const i = argv.indexOf('--' + name); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : def; };
const flag = (name) => argv.includes('--' + name);

const BASE = (opt('base', '') || '').replace(/\/$/, '');
if (!BASE) { console.error('Missing --base http://<store-slug>.localhost:<port>'); process.exit(2); }
const API = opt('api', 'https://api.solvexo.store');
const OUT = path.resolve(opt('out', path.join(__dirname, 'out')));
const WIDTHS = opt('widths', '1440,820,390').split(',').map(Number);
const ALL_THEMES = ['theme-03-fashion', 'theme-04-tech', 'theme-05-ledup', 'theme-06-freshcart', 'theme-07-gravity', 'theme-08-service'];
const THEMES = opt('themes', ALL_THEMES.join(',')).split(',');
const PAGE_KEYS = opt('pages', 'home,collection,product,cart,blog,faqs,login').split(',');
const SHOTS = !flag('no-shots');
const STRICT = flag('strict');

/** One place for the pass/fail numbers (LCP/CLS follow Google's "good" thresholds). */
const RULES = { lcpMs: 2500, cls: 0.1, axeImpacts: ['serious', 'critical'] };

// Requests that are not the store's fault (ads, fonts, third-party widgets) must not fail a theme.
const IGNORE_REQUEST = /google-analytics|googletagmanager|facebook|doubleclick|fonts\.(googleapis|gstatic)|youtube|stripe\.com|sentry|hotjar|clarity\.ms|cloudinary|unsplash|pexels|openstreetmap/i;
const IGNORE_CONSOLE = /Download the React DevTools|\[vite\]|favicon|Failed to load resource|third-party cookie|stripe/i;

const axeSource = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');

function rewriteTheme(node, themeId) {
  if (Array.isArray(node)) { node.forEach((n) => rewriteTheme(n, themeId)); return; }
  if (node && typeof node === 'object') {
    for (const k of Object.keys(node)) {
      if (k === 'themeDefinitionId' && node[k]) node[k] = themeId;
      else rewriteTheme(node[k], themeId);
    }
  }
}

async function setupRouting(context, themeId) {
  await context.route(API + '/**', async (route) => {
    const req = route.request();
    const cors = { 'access-control-allow-origin': req.headers()['origin'] || '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'access-control-allow-credentials': 'true' };
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    try {
      const res = await route.fetch();
      const headers = { ...res.headers(), ...cors };
      delete headers['content-encoding']; delete headers['content-length'];
      const type = String(headers['content-type'] || '');
      if (!type.includes('json')) return route.fulfill({ status: res.status(), headers, body: await res.body() });
      let json;
      try { json = JSON.parse(await res.text()); } catch { return route.fulfill({ status: res.status(), headers, body: await res.body() }); }
      if (/\/api\/store\/public\/bootstrap/.test(req.url()) && json && json.data) {
        if (!json.data.theme) json.data.theme = { themeDefinitionId: themeId };
        // A store locked for wholesale/password would hide every theme behind a gate: not what is measured here.
        if (json.data.store) json.data.store.wholesaleOnly = false;
      }
      rewriteTheme(json, themeId);
      return route.fulfill({ status: res.status(), headers: { ...headers, 'content-type': 'application/json' }, body: JSON.stringify(json) });
    } catch {
      return route.abort();
    }
  });
}

async function discoverPaths(page) {
  // After the home page loaded: the first collection, product and blog links the theme itself shows.
  return page.evaluate(() => {
    const hrefs = [...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href') || '').filter((h) => h.startsWith('/') && !h.startsWith('//'));
    const find = (re) => hrefs.find((h) => re.test(h));
    return { collection: find(/^\/collections\/[^/?#]+/) || find(/^\/category\/[^/?#]+/) || '/collections', product: find(/^\/product\/[^/?#]+/) || null, blog: find(/^\/blogs?(\/|$)/) || '/blog' };
  });
}

function pageUrl(key, found) {
  switch (key) {
    case 'home': return '/';
    case 'collection': return found.collection;
    case 'product': return found.product;
    case 'cart': return '/cart';
    case 'blog': return found.blog;
    case 'faqs': return '/faqs';
    case 'login': return '/login';
    default: return key.startsWith('/') ? key : null;
  }
}

const INIT = () => {
  window.__q = { lcp: 0, cls: 0 };
  try {
    new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__q.lcp = Math.max(window.__q.lcp, e.startTime); }).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__q.cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
  } catch { /* old engine: numbers stay 0 */ }
};

async function settle(page) {
  await page.waitForLoadState('networkidle', { timeout: 25000 }).catch(() => {});
  await page.waitForTimeout(1500);
  // Close the cookie layer so it does not hide the page or fail contrast on its own.
  for (const name of [/^accept( all)?$/i, /^(reject|decline)( all)?$/i, /^no thanks$/i]) {
    const b = page.getByRole('button', { name }).first();
    if (await b.count().catch(() => 0)) { await b.click({ timeout: 800 }).catch(() => {}); break; }
  }
  await page.waitForTimeout(400);
}

async function measure(page, width, key, themeId, shotsDir) {
  const result = { key, url: page.url(), width, errors: [], failedRequests: [], overflow: false, axe: [], brokenLinks: [], lcpMs: 0, cls: 0, shot: null };
  const info = await page.evaluate(() => {
    // Sideways scroll = the page or a full-screen scroll area (the app scrolls inside a div) is wider than the screen.
    // Elements clipped by overflow:hidden (marquees, carousels) are fine, so only real scroll widths are compared.
    const docW = document.documentElement.clientWidth;
    let max = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth);
    for (const el of document.querySelectorAll('body *')) {
      // A product row or carousel that scrolls sideways on purpose is wide but short: only a scroll area that also fills the screen height counts.
      // Only the app's own root scroller counts (a table or carousel inside a card scrolls sideways on purpose): at most 3 levels below <body>.
      let depth = 0; for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) depth++;
      if (depth <= 3 && el.clientWidth >= docW * 0.9 && el.clientHeight >= window.innerHeight * 0.9 && el.scrollWidth > el.clientWidth + 2) {
        const ox = getComputedStyle(el).overflowX;
        if (ox === 'auto' || ox === 'scroll') max = Math.max(max, docW + (el.scrollWidth - el.clientWidth));
      }
    }
    const hrefs = [...new Set([...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href') || '').filter((h) => h.startsWith('/') && !h.startsWith('//') && !/[?#]/.test(h)))].slice(0, 40);
    return { docW, max, hrefs, q: window.__q || { lcp: 0, cls: 0 } };
  });
  result.overflow = info.max > info.docW + 2;
  result.overflowBy = Math.max(0, info.max - info.docW);
  result.lcpMs = Math.round(info.q.lcp);
  result.cls = +info.q.cls.toFixed(3);
  await page.evaluate(axeSource);
  result.axe = await page.evaluate(async (impacts) => {
    const r = await window.axe.run(document, { resultTypes: ['violations'] });
    return r.violations.filter((v) => impacts.includes(v.impact)).map((v) => ({ id: v.id, impact: v.impact, help: v.help, count: v.nodes.length, sample: v.nodes.slice(0, 2).map((n) => n.target.join(' ').slice(0, 120)) }));
  }, RULES.axeImpacts);
  if (SHOTS) {
    fs.mkdirSync(shotsDir, { recursive: true });
    result.shot = path.join(shotsDir, `${themeId}__${key}__${width}.png`);
    await page.screenshot({ path: result.shot }).catch(() => { result.shot = null; });
  }
  result._hrefs = info.hrefs;
  return result;
}

async function checkLinks(context, hrefs, cache) {
  const broken = [];
  for (const h of hrefs) {
    if (cache.has(h)) { if (cache.get(h)) broken.push(h); continue; }
    const p = await context.newPage();
    let bad = false;
    try {
      const resp = await p.goto(BASE + h, { waitUntil: 'domcontentloaded', timeout: 20000 });
      await p.waitForTimeout(900);
      const text = await p.evaluate(() => document.body.innerText.slice(0, 300).toLowerCase());
      bad = (resp && resp.status() >= 500) || /page not found|something went wrong|couldn't load|can't load/.test(text);
    } catch { bad = true; }
    await p.close();
    cache.set(h, bad);
    if (bad) broken.push(h);
  }
  return broken;
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const shotsDir = path.join(OUT, 'shots');
  const browser = await chromium.launch({ channel: 'chrome' }).catch(() => chromium.launch());
  const report = { when: new Date().toISOString(), base: BASE, rules: RULES, themes: {} };
  let failures = 0, warnings = 0;

  for (const themeId of THEMES) {
    const entries = [];
    const linkCache = new Map();
    let found = null;
    for (const width of WIDTHS) {
      const context = await browser.newContext({ viewport: { width, height: width >= 1000 ? 900 : 820 }, deviceScaleFactor: 1 });
      await context.addInitScript(INIT);
      await setupRouting(context, themeId);
      for (const key of PAGE_KEYS) {
        const page = await context.newPage();
        const errors = [], failedRequests = [];
        page.on('pageerror', (e) => errors.push('pageerror: ' + String(e.message).slice(0, 200)));
        page.on('console', (m) => { if (m.type() === 'error' && !IGNORE_CONSOLE.test(m.text())) errors.push('console: ' + m.text().slice(0, 200)); });
        page.on('requestfailed', (r) => { const u = r.url(); const why = (r.failure() && r.failure().errorText) || ''; if (!IGNORE_REQUEST.test(u) && !/ERR_ABORTED/.test(why)) failedRequests.push(u.slice(0, 120) + ' ' + why); });
        page.on('response', (r) => { const u = r.url(); if (r.status() >= 500 && !IGNORE_REQUEST.test(u)) failedRequests.push(u.slice(0, 120) + ' HTTP ' + r.status()); });
        try {
          if (!found) {
            await page.goto(BASE + '/', { waitUntil: 'domcontentloaded', timeout: 45000 });
            await settle(page);
            found = await discoverPaths(page);
          }
          const target = pageUrl(key, found);
          if (!target) { entries.push({ key, width, skipped: 'no such link on the home page' }); await page.close(); continue; }
          await page.goto(BASE + target, { waitUntil: 'domcontentloaded', timeout: 45000 });
          await settle(page);
          const r = await measure(page, width, key, themeId, shotsDir);
          r.errors = errors; r.failedRequests = failedRequests; r.url = page.url();
          if (width === WIDTHS[0]) r.brokenLinks = await checkLinks(context, r._hrefs, linkCache);
          delete r._hrefs;
          entries.push(r);
        } catch (e) {
          entries.push({ key, width, fatal: String(e.message).slice(0, 200), errors, failedRequests });
        }
        await page.close();
      }
      await context.close();
    }
    report.themes[themeId] = entries;
    const bad = entries.filter((e) => e.fatal || (e.errors && e.errors.length) || (e.failedRequests && e.failedRequests.length) || e.overflow || (e.axe && e.axe.length) || (e.brokenLinks && e.brokenLinks.length)).length;
    console.log(`${themeId}: ${entries.length} runs, ${bad} with findings`);
  }
  await browser.close();

  // Verdict + markdown report
  const lines = ['# Theme quality report', '', `${report.when} - base ${BASE} - widths ${WIDTHS.join('/')} - pages ${PAGE_KEYS.join(', ')}`, '',
    `Rules: no console/page errors, no failed first-party request, no sideways scroll, no axe serious/critical finding, no broken internal link. LCP > ${RULES.lcpMs} ms and CLS > ${RULES.cls} ${STRICT ? 'fail' : 'warn'}.`, '',
    '| Theme | Runs | Fail | Warn |', '|---|---|---|---|'];
  const detail = [];
  for (const [themeId, entries] of Object.entries(report.themes)) {
    let f = 0, w = 0;
    const items = [];
    for (const e of entries) {
      const tag = `${e.key}@${e.width}`;
      if (e.skipped) { w++; items.push(`- WARN ${tag}: skipped (${e.skipped})`); continue; }
      if (e.fatal) { f++; items.push(`- FAIL ${tag}: could not load (${e.fatal})`); continue; }
      for (const x of e.errors) { f++; items.push(`- FAIL ${tag}: ${x}`); }
      for (const x of e.failedRequests) { f++; items.push(`- FAIL ${tag}: request ${x}`); }
      if (e.overflow) { f++; items.push(`- FAIL ${tag}: sideways scroll (${e.overflowBy}px wider than the screen)`); }
      for (const a of e.axe) { f++; items.push(`- FAIL ${tag}: axe ${a.impact} ${a.id} x${a.count} - ${a.help} (${a.sample.join(' | ')})`); }
      for (const h of e.brokenLinks || []) { f++; items.push(`- FAIL ${tag}: broken link ${h}`); }
      if (e.lcpMs > RULES.lcpMs) { if (STRICT) f++; else w++; items.push(`- ${STRICT ? 'FAIL' : 'WARN'} ${tag}: LCP ${e.lcpMs} ms`); }
      if (e.cls > RULES.cls) { if (STRICT) f++; else w++; items.push(`- ${STRICT ? 'FAIL' : 'WARN'} ${tag}: CLS ${e.cls}`); }
    }
    failures += f; warnings += w;
    lines.push(`| ${themeId} | ${entries.length} | ${f} | ${w} |`);
    detail.push(`## ${themeId}`, '', ...(items.length ? items : ['No findings.']), '');
  }
  lines.push('', ...detail);
  fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(report, null, 1));
  fs.writeFileSync(path.join(OUT, 'REPORT.md'), lines.join('\n'));
  console.log(`\n${failures} failure(s), ${warnings} warning(s). Report: ${path.join(OUT, 'REPORT.md')}`);
  process.exit(failures ? 1 : 0);
})();
