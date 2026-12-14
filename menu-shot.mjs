import { chromium } from '@playwright/test';
const base = 'http://127.0.0.1:3100';
const routes = [['users','/ar/admin/users'],['quotas','/ar/admin/quotas']];
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 360, height: 800 } });
await ctx.route('**/api/auth/session*', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ user: { id: 'u1', name: 'Admin', email: 'a@b.test', role: 'admin' }, expires: '2099-01-01T00:00:00.000Z' }) }));
const page = await ctx.newPage();
for (const [name, path] of routes) {
  await page.goto(base + path, { waitUntil: 'networkidle' });
  const trigger = page.locator('tbody tr button[aria-label]').first();
  await trigger.click();
  await page.waitForTimeout(600);
  const items = await page.locator('[role="menuitem"]').allInnerTexts();
  const box = await page.locator('[role="menu"]').first().boundingBox();
  console.log(name, 'items=', JSON.stringify(items), 'menuBox=', JSON.stringify(box), 'docWidth=', await page.evaluate(() => document.documentElement.scrollWidth));
  await page.screenshot({ path: `/downloads/menu-360-${name}.png` });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
}
await browser.close();
