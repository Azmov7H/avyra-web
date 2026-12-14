import { chromium } from '@playwright/test';
import fs from 'node:fs';
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
await ctx.addCookies([{ name: 'auth_session', value: 'fixture', domain: '127.0.0.1', path: '/' }]);
const page = await ctx.newPage();
await page.route('**/api/auth/session*', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: { authenticated: true, user: { id: 'x', email: 'a@b.c', firstName: 'أ', lastName: 'م', role: 'super_admin', plan: 'studio' } } }) }));
// Kill the prefetch and hold the real navigation, so the loading shell has to show.
await page.route('**/ar/admin/users*', async (route) => {
  const headers = route.request().headers();
  if (headers['next-router-prefetch'] === '1') { await route.abort(); return; }
  await new Promise((r) => setTimeout(r, 6000));
  await route.continue();
});
await page.goto('http://127.0.0.1:3100/ar/admin/credits', { waitUntil: 'domcontentloaded', timeout: 90000 });
await page.waitForSelector('table tbody tr', { timeout: 60000 }).catch(() => {});
const before = await page.evaluate(() => ({ ths: document.querySelectorAll('thead th').length, tableTop: Math.round(document.querySelector('table')?.getBoundingClientRect().top ?? -1) }));
await page.locator('a[href$="/admin/users"]:visible').first().click({ noWaitAfter: true, timeout: 20000 });
let during = null;
let shot = false;
for (let i = 0; i < 60; i += 1) {
  try {
    const m = await page.evaluate(() => ({
      busy: Boolean(document.querySelector('[aria-busy="true"]')),
      ths: document.querySelectorAll('thead th').length,
      rows: document.querySelectorAll('tbody tr').length,
      tableTop: Math.round(document.querySelector('table')?.getBoundingClientRect().top ?? -1),
    }));
    if (m.busy) { during = m; fs.writeFileSync('/downloads/skeleton-desktop.png', await page.screenshot({ fullPage: true })); shot = true; break; }
  } catch { /* mid-navigation */ }
  await page.waitForTimeout(150);
}
await page.waitForTimeout(2500);
const after = await page.evaluate(() => ({ ths: document.querySelectorAll('thead th').length, rows: document.querySelectorAll('tbody tr').length, tableTop: Math.round(document.querySelector('table')?.getBoundingClientRect().top ?? -1) }));
console.log(JSON.stringify({ before, during, shot, after }, null, 2));
await browser.close();
