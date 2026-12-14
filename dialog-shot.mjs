import { chromium } from '@playwright/test';
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
for (const [w, h] of [[360, 800], [390, 844]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  await ctx.addCookies([{ name: 'auth_session', value: 'fixture', domain: '127.0.0.1', path: '/' }]);
  const page = await ctx.newPage();
  await page.route('**/api/auth/session*', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: { authenticated: true, user: { id: 'x', email: 'alihak31328+avyraqa1@gmail.com', role: 'super_admin' } } }) }));
  await page.goto('http://127.0.0.1:3100/ar/admin/credits', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'إضافة نقاط' }).first().click();
  await page.waitForTimeout(1200);
  const box = await page.locator('[role=dialog]').boundingBox();
  const viewport = page.viewportSize();
  const submitVisible = await page.getByRole('button', { name: 'إضافة النقاط' }).isVisible().catch(() => false);
  console.log(`${w}x${h} dialog=${box ? Math.round(box.width) + 'x' + Math.round(box.height) : 'none'} viewport=${viewport.width}x${viewport.height} tallerThanScreen=${box ? box.height > viewport.height : 'n/a'} submitVisible=${submitVisible}`);
  await page.screenshot({ path: `/downloads/resp-${w}-grant-dialog.png` });
  await ctx.close();
}
await browser.close();
