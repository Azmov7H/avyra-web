import { chromium } from '@playwright/test';
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
await ctx.addCookies([{ name: 'auth_session', value: 'fixture', domain: '127.0.0.1', path: '/' }]);
const page = await ctx.newPage();
await page.route('**/api/auth/session*', (route) =>
  route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: { authenticated: true, user: { id: '6b11971a7cb9d40c1f4294f1', email: 'alihak31328+avyraqa1@gmail.com', firstName: 'أيمن', lastName: 'منصور', role: 'super_admin', plan: 'studio' } } }) }),
);
const snap = async () => {
  try {
    return await page.evaluate(() => ({
      busy: Boolean(document.querySelector('[aria-busy="true"]')),
      height: document.documentElement.scrollHeight,
      tableRows: document.querySelectorAll('tbody tr').length,
      ths: document.querySelectorAll('thead th').length,
    }));
  } catch { return { error: 'context destroyed' }; }
};
page.goto('http://127.0.0.1:3100/ar/admin/users', { waitUntil: 'commit', timeout: 60000 }).catch(() => {});
await page.waitForTimeout(900);
const loading = await snap();
const sawSkeleton = loading.busy === true;
if (sawSkeleton) await page.screenshot({ path: '/downloads/skeleton-loading.png', fullPage: true });
await page.waitForSelector('[aria-busy="true"]', { state: 'detached', timeout: 30000 }).catch(() => {});
await page.waitForTimeout(1000);
const loaded = await snap();
await page.screenshot({ path: '/downloads/skeleton-loaded.png', fullPage: true });
console.log(JSON.stringify({ sawSkeleton, loading, loaded }, null, 2));
await browser.close();
