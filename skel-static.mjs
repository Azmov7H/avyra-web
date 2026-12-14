import { chromium } from '@playwright/test';
import fs from 'node:fs';
const html = fs.readFileSync('/tmp/shell-static.html', 'utf8');
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
const page = await ctx.newPage();
await page.route('**/_next/static/chunks/**', (r) => r.abort());
await page.setContent(html, { waitUntil: 'load' });
await page.waitForTimeout(800);
const info = await page.evaluate(() => ({
  busy: Boolean(document.querySelector('[aria-busy="true"]')),
  ths: document.querySelectorAll('thead th').length,
  rows: document.querySelectorAll('tbody tr').length,
  tableTop: Math.round(document.querySelector('table')?.getBoundingClientRect().top ?? -1),
}));
await page.screenshot({ path: '/downloads/skeleton-loading.png', fullPage: true });
console.log(JSON.stringify(info));
await browser.close();
