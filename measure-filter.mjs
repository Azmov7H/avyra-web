import { chromium } from '@playwright/test';
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
await ctx.addCookies([{ name: 'auth_session', value: 'fixture', domain: '127.0.0.1', path: '/' }]);
const page = await ctx.newPage();
await page.route('**/api/auth/session*', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: { authenticated: true, user: { id: 'x', email: 'a@b.c', firstName: 'أ', lastName: 'م', role: 'super_admin', plan: 'studio' } } }) }));
await page.goto('http://127.0.0.1:3100/ar/admin/users', { waitUntil: 'networkidle', timeout: 60000 });
await page.waitForTimeout(600);
const boxes = await page.evaluate(() => {
  const main = document.querySelector('h1')?.closest('div.space-y-4');
  const out = [];
  if (main) for (const child of Array.from(main.children)) {
    const r = child.getBoundingClientRect();
    out.push({ tag: child.tagName, cls: (child.className || '').toString().slice(0, 60), top: Math.round(r.top), h: Math.round(r.height) });
  }
  const h1 = document.querySelector('h1')?.getBoundingClientRect();
  return { h1: h1 ? { top: Math.round(h1.top), h: Math.round(h1.height) } : null, out };
});
console.log(JSON.stringify(boxes, null, 2));
await browser.close();
