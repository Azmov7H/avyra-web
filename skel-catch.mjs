import { chromium } from '@playwright/test';
import fs from 'node:fs';
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
await ctx.addCookies([{ name: 'auth_session', value: 'fixture', domain: '127.0.0.1', path: '/' }]);
const page = await ctx.newPage();
await page.route('**/api/auth/session*', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: { authenticated: true, user: { id: 'x', email: 'a@b.c', firstName: 'أ', lastName: 'م', role: 'super_admin', plan: 'studio' } } }) }));
page.goto('http://127.0.0.1:3100/ar/admin/users', { waitUntil: 'commit', timeout: 90000 }).catch(() => {});
let saved = null;
for (let i = 0; i < 60; i += 1) {
  try {
    const busy = await page.evaluate(() => Boolean(document.querySelector('[aria-busy="true"]')));
    if (busy) {
      const buf = await page.screenshot({ fullPage: true });
      fs.writeFileSync('/downloads/skeleton-loading.png', buf);
      saved = { at: i * 150, busy };
      break;
    }
  } catch { /* document swap mid-stream */ }
  await page.waitForTimeout(150);
}
console.log(JSON.stringify({ saved }));
await browser.close();
