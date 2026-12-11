// Re-shoots the full-page thumbnails used by /themes. Run: node scripts/refresh-themes-screenshots.cjs [slug ...]
// Slugs and URLs live in SITES below; keep in sync with STORES in src/features/buyer/pages/ThemesPage.tsx.
const { chromium } = require('playwright');
const path = require('path');
const out = path.join(__dirname, '..', 'public', 'themes-showcase');
require('fs').mkdirSync(out, { recursive: true });
const SITES = [
  ['amarawears', 'https://amarawears.com/'], ['mpublishers', 'https://www.mpublishers.com/'],
  ['elvoris', 'https://elvoris-watches.solvexo.store/'], ['booknest', 'https://book-nest.solvexo.store/'],
  ['kksfoods', 'https://kks-foods.solvexo.store/'], ['unitedking', 'https://united-king-bakery.solvexo.store/'],
  ['arfabrics', 'https://ar-fabrics.solvexo.store/'], ['hhemani', 'https://hhemani.solvexo.store/'],
  ['saeedanwaroud', 'https://saeedanwaroud.solvexo.store/'], ['vitanox', 'https://www.vitanoxpk.com/'],
  ['pawsy', 'https://pawsy.solvexo.store/'],
];
(async () => {
  const only = process.argv.slice(2);
  const b = await chromium.launch({ channel: 'chrome' }).catch(() => chromium.launch());
  const W = 1440, H = 1000, MAX = 7;
  for (const [n, u] of SITES.filter(s => !only.length || only.includes(s[0]))) {
    const p = await b.newPage({ viewport: { width: W, height: H } });
    try { await p.goto(u, { waitUntil: 'networkidle', timeout: 60000 }); } catch (e) { console.log(n, 'warn', e.message.slice(0, 60)); }
    await p.waitForTimeout(3500);
    for (const t of ['Accept all', 'Accept All', 'Accept', 'Reject all', 'Reject All']) {
      const c = p.getByRole('button', { name: t }).first();
      if (await c.count()) { await c.click().catch(() => {}); break; }
    }
    // close newsletter / promo pop-ups
    for (const sel of ['[role=dialog] button[aria-label*=lose i]', '[aria-label="Close"]', '[aria-label="close"]', 'button:has-text("No thanks")']) {
      const c = p.locator(sel).first();
      if (await c.count()) { await c.click({ timeout: 800 }).catch(() => {}); }
    }
    await p.getByRole('button', { name: /^(×|✕|x|close)/i }).first().click({ timeout: 800 }).catch(() => {});
    await p.keyboard.press('Escape');
    await p.evaluate(() => { document.querySelectorAll('[role=dialog],[aria-modal=true]').forEach(e => e.remove()); document.querySelectorAll('*').forEach(e => { const st = getComputedStyle(e); if (st.position === 'fixed' && e.scrollHeight <= e.clientHeight + 50 && e.clientWidth > innerWidth * 0.9 && e.clientHeight > innerHeight * 0.9) e.remove(); }); });
    await p.waitForTimeout(1200);
    // find the scrolling element (the app scrolls inside a div, not the window)
    const info = await p.evaluate(() => {
      let best = document.scrollingElement, bh = best.scrollHeight;
      for (const el of document.querySelectorAll('*')) {
        const o = getComputedStyle(el).overflowY;
        if ((o === 'auto' || o === 'scroll') && el.scrollHeight > bh + 50 && el.clientHeight > 400) { best = el; bh = el.scrollHeight; }
      }
      window.__sc = best;
      return { total: bh };
    });
    // warm-up pass: scroll the whole page once so lazy sections mount, then back to top
    await p.mouse.move(W / 2, H / 2);
    for (let y = 0; y < info.total; y += 500) { await p.mouse.wheel(0, 500); await p.waitForTimeout(150); }
    await p.waitForTimeout(1200);
    await p.evaluate(() => window.__sc.scrollTo(0, 0));
    await p.waitForTimeout(1200);
    const slices = Math.min(MAX, Math.ceil(info.total / H));
    const shots = [];
    for (let i = 0; i < slices; i++) {
            await p.mouse.move(W / 2, H / 2);
      if (i > 0) { for (let k = 0; k < 5; k++) { await p.mouse.wheel(0, H / 5); await p.waitForTimeout(250); } }
      await p.waitForTimeout(1800);
      const y = await p.evaluate(() => Math.round(window.__sc.scrollTop || window.scrollY || 0));
      if (i === 1) await p.evaluate(() => { // hide sticky/fixed bars after the first slice so they do not repeat
        document.querySelectorAll('*').forEach(e => { const c = getComputedStyle(e).position; if ((c === 'fixed' || c === 'sticky') && e.getBoundingClientRect().height < 300) e.style.visibility = 'hidden'; });
      });
      const buf = await p.screenshot({ type: 'jpeg', quality: 80 });
      shots.push({ y, data: buf.toString('base64') });
    }
    const q = await b.newPage();
    const jpg = await q.evaluate(async ({ shots, W, H, total }) => {
      const cv = document.createElement('canvas'); const hh = Math.min(total, shots.length * H);
      cv.width = W; cv.height = Math.min(hh, (shots[shots.length - 1].y + H));
      const ctx = cv.getContext('2d');
      for (const sh of shots) {
        const im = new Image(); im.src = 'data:image/jpeg;base64,' + sh.data; await im.decode();
        ctx.drawImage(im, 0, sh.y);
      }
      return cv.toDataURL('image/jpeg', 0.7).split(',')[1];
    }, { shots, W, H, total: info.total });
    require('fs').writeFileSync(path.join(out, n + '.jpg'), Buffer.from(jpg, 'base64'));
    console.log(n, 'ok', slices);
    await q.close(); await p.close();
  }
  await b.close();
})();
