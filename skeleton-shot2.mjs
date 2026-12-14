import { chromium } from '@playwright/test';
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
await ctx.addCookies([{ name: 'auth_session', value: 'fixture', domain: '127.0.0.1', path: '/' }]);
const page = await ctx.newPage();
await page.route('**/api/auth/session*', (route) =>
  route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: { authenticated: true, user: { id: '6b11971a7cb9d40c1f4294f1', email: 'alihak31328+avyraqa1@gmail.com', firstName: 'أيمن', lastName: 'منصور', role: 'super_admin', plan: 'studio' } } }) }),
);
// Hold the client-side fetch for the target route so the loading shell stays up long enough to judge.
await page.route('**/ar/admin/users*', async (route) => {
  if (route.request().headers()['rsc'] === '1') {
    await new Promise((r) => setTimeout(r, 6000));
  }
  await route.continue();
});
const measure = async (label) => {
  try {
    return await page.evaluate((lbl) => {
      const busy = document.querySelector('[aria-busy="true"]');
      const table = document.querySelector('table');
      const h1 = document.querySelector('h1');
      return {
        label: lbl,
        busy: Boolean(busy),
        h1Top: h1 ? Math.round(h1.getBoundingClientRect().top) : null,
        tableTop: table ? Math.round(table.getBoundingClientRect().top) : null,
        ths: document.querySelectorAll('thead th').length,
        rows: document.querySelectorAll('tbody tr').length,
        docHeight: document.documentElement.scrollHeight,
      };
    }, label);
  } catch (e) { return { label, error: String(e).slice(0, 80) }; }
};
await page.goto('http://127.0.0.1:3100/ar/admin/credits', { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForSelector('table tbody tr', { timeout: 30000 }).catch(() => {});
await page.waitForTimeout(600);
const before = await measure('credits-loaded');
// client-side navigation to a route that has a loading.tsx
// Desktop width: the sidebar is always open, so no sheet covers the page.
const link = page.locator('a[href$="/admin/users"]:visible').first();
await link.click({ noWaitAfter: true, timeout: 15000 });
let during = { label: 'users-loading', busy: false };
let shot = false;
for (let i = 0; i < 40; i += 1) {
  const m = await measure('users-loading');
  if (m.busy) {
    during = m;
    // The menu sheet is still closing over the page; drop it so the shot shows the skeleton itself.
    await page.evaluate(() => document.querySelector('[role="dialog"]')?.remove());
    await page.waitForTimeout(200);
    await page.screenshot({ path: '/downloads/skeleton-loading.png', fullPage: true });
    shot = true;
    break;
  }
  await page.waitForTimeout(250);
}
during.shot = shot;
await page.waitForSelector('[aria-busy="true"]', { state: 'detached', timeout: 30000 }).catch(() => {});
await page.waitForTimeout(900);
const after = await measure('users-loaded');
await page.screenshot({ path: '/downloads/skeleton-loaded.png', fullPage: true });
console.log(JSON.stringify({ before, during, after }, null, 2));
await browser.close();
