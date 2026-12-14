import { chromium } from '@playwright/test';
const [,, path] = process.argv;
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 360, height: 800 } });
await ctx.route('**/api/auth/session*', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ user: { id: 'u1', name: 'Admin', email: 'a@b.test', role: 'admin' }, expires: '2099-01-01T00:00:00.000Z' }) }));
const page = await ctx.newPage();
await page.goto('http://127.0.0.1:3100' + path, { waitUntil: 'networkidle' });
const info = await page.evaluate(() => {
  const t = document.querySelector('table');
  const ths = [...t.querySelectorAll('thead th')].map((th) => ({ label: th.innerText.trim(), w: Math.round(th.getBoundingClientRect().width) }));
  return { table: Math.round(t.getBoundingClientRect().width), ths };
});
console.log(JSON.stringify(info, null, 1));
await browser.close();
