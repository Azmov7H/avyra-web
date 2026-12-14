import { chromium } from '@playwright/test';

const ROUTES = [
  ['overview', '/ar/admin'],
  ['users', '/ar/admin/users'],
  ['credits', '/ar/admin/credits'],
  ['quotas', '/ar/admin/quotas'],
  ['renders', '/ar/admin/renders'],
  ['projects', '/ar/admin/projects'],
  ['preparations', '/ar/admin/preparations'],
  ['ai-operations', '/ar/admin/ai-operations'],
  ['system-health', '/ar/admin/system-health'],
  ['audit-logs', '/ar/admin/audit-logs'],
  ['subscriptions', '/ar/admin/subscriptions'],
  ['settings', '/ar/admin/settings'],
];

const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
for (const [w, h] of [[360, 800], [390, 844]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  await ctx.addCookies([{ name: 'auth_session', value: 'fixture', domain: '127.0.0.1', path: '/' }]);
  const page = await ctx.newPage();
  // The client session query would otherwise bounce a fixture session to /login.
  await page.route('**/api/auth/session*', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: { authenticated: true, user: { id: '6b11971a7cb9d40c1f4294f1', email: 'alihak31328+avyraqa1@gmail.com', firstName: 'أيمن', lastName: 'منصور', role: 'super_admin', plan: 'studio' } } }) }),
  );
  for (const [name, path] of ROUTES) {
    await page.goto(`http://127.0.0.1:3100${path}`, { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {});
    await page.waitForTimeout(700);
    const metrics = await page.evaluate(() => {
      const doc = document.documentElement;
      let widest = null;
      for (const el of document.querySelectorAll('body *')) {
        const r = el.getBoundingClientRect();
        if (r.width > doc.clientWidth + 1 && (!widest || r.width > widest.width)) {
          widest = { width: Math.round(r.width), tag: el.tagName.toLowerCase(), cls: (el.className || '').toString().slice(0, 60) };
        }
      }
      return { scrollWidth: doc.scrollWidth, clientWidth: doc.clientWidth, title: document.title, widest };
    }).catch(() => ({}));
    const overflow = metrics.scrollWidth > metrics.clientWidth + 1;
    console.log(`${w}x${h} ${name.padEnd(14)} ${overflow ? 'OVERFLOW ' + metrics.scrollWidth + 'px' : 'fits'}${metrics.widest ? ' widest=' + metrics.widest.tag + '.' + metrics.widest.cls + ' (' + metrics.widest.width + 'px)' : ''}`);
    await page.screenshot({ path: `/downloads/resp-${w}-${name}.png`, fullPage: true });
  }
  await ctx.close();
}
await browser.close();
