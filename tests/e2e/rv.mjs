/* Tech review: findings on a project full of common mistakes, no false alarms on a small clean-ish one,
   downloads, and privacy on published pages. Run from tests/e2e with the app on http://localhost:3210:
     node rv.mjs                          (needs playwright-core and Microsoft Edge) */
import { chromium } from 'playwright-core';
import fs from 'fs';
const B = process.argv[2] || 'http://localhost:3210';
const b = await chromium.launch({ channel: 'msedge' });
const c = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce', acceptDownloads: true }); const p = await c.newPage(); p.setDefaultTimeout(90000);
const errs = []; p.on('pageerror', (e) => errs.push(e.message.slice(0, 200)));
let pass = 0, fail = 0; const T = async (n, f) => { try { await f(); pass++; console.log('ok  ', n); } catch (e) { fail++; console.log('FAIL', n, e.message.split('\n')[0]); } };
const A = (x, m) => { if (!x) throw Error(m); };
const titles = () => p.$$eval('li[id^="r"] > button', (L) => L.map((x) => x.innerText.replace(/\s+/g, ' ').trim()));
const upload = async (zip, title) => { await p.goto(B + '/app/analyze'); await p.getByRole('button', { name: /Upload a ZIP/ }).click(); await p.locator('#file').setInputFiles(zip); await p.locator('#title').fill(title); await p.getByRole('button', { name: 'Continue' }).click(); await p.getByRole('radio', { name: 'Software application' }).click(); await p.getByRole('button', { name: 'Continue' }).click(); await p.getByRole('button', { name: 'Start analysis' }).click(); await p.waitForURL(/analyze\/[a-z]/, { timeout: 120000 }); await p.getByText('Saved', { exact: true }).waitFor(); await p.getByRole('tab', { name: 'Tech review' }).click(); await p.waitForTimeout(600); };

await p.goto(B + '/signup'); await p.waitForTimeout(800); await p.locator('#a-name').fill('Review Test'); await p.locator('#a-email').fill(`rv${Date.now()}@example.test`); await p.locator('#a-pw').fill('correct-horse-9'); await p.getByRole('button', { name: 'Create account' }).click(); await p.waitForURL(/\/app$/);

await T('mistakes are found, with evidence', async () => {
  await upload('fixtures/taskly.zip', 'Taskly');
  const t = (await titles()).join('\n');
  for (const s of ['A secret has a browser-visible name', 'Database queries are built from text', 'routes change data without checking who is calling', 'Passwords may be saved as plain text', 'HTML is inserted into the page directly', 'Errors are caught and then ignored', 'Network requests assume they always succeed', 'An effect runs after every render', 'Requests or queries run one at a time inside loops', 'The app calls localhost addresses', 'package is used but not installed', 'Some packages accept any version', 'Images have no alt text', 'Clickable areas are not buttons', 'Required settings are not documented', 'There are no automated tests', 'The README does not say how to run the project']) A(t.includes(s), 'missing: ' + s);
  A(!/Sign-in is handled by a proven method/.test(t), 'claimed good sign-in');
  await p.locator('li[id^="r"] > button').first().click(); await p.getByText('How to fix it').first().waitFor(); A(await p.getByText('Evidence').first().isVisible(), 'no evidence tag');
});
await T('request flows are traced', async () => {
  const rows = await p.$$eval('table tbody tr', (L) => L.map((x) => x.innerText.replace(/\s+/g, ' ')));
  A(rows.some((r) => /\/api\/tasks/.test(r) && /app\/page\.tsx/.test(r) && /tasks \(INSERT\)/.test(r)), 'tasks flow: ' + rows.join(' | '));
  A(rows.some((r) => /\/api\/login/.test(r)), 'login flow');
});
await T('filters narrow the list', async () => {
  const all = (await titles()).length; await p.getByRole('button', { name: /^Fix \d+$/ }).click(); const fx = await titles(); A(fx.length < all && fx.every((x) => x.startsWith('Fix')), 'fix filter');
  await p.getByRole('button', { name: /^All \d+$/ }).click(); await p.getByLabel('Area').selectOption('Accessibility'); const ac = await titles(); A(ac.length >= 2 && ac.length < all, 'area filter'); await p.getByLabel('Area').selectOption('all');
});
await T('technical document downloads', async () => {
  await p.getByRole('button', { name: 'Download' }).click(); const [d] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: /Technical document/ }).click()]); const md = fs.readFileSync(await d.path(), 'utf8');
  A(/^# Taskly: technical review/.test(md) && /## How requests flow/.test(md) && /\*\*How to fix it\.\*\*/.test(md) && /## Terms used/.test(md), 'markdown sections');
  await p.getByRole('button', { name: 'Download' }).click(); const [h] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: /Printable page/ }).click()]); const html = fs.readFileSync(await h.path(), 'utf8'); A(/<table>/.test(html) && /<h2>Security<\/h2>/.test(html), 'printable html');
});
await T('no false alarms on the demo project', async () => {
  await upload('fixtures/demo.zip', 'Demo'); const t = (await titles()).join('\n');
  A(/A secrets file is part of the project/.test(t), 'secret file'); for (const s of ['Database queries are built from text', 'Passwords may be saved', 'An effect runs after every render', 'used but not installed']) A(!t.includes(s), 'false alarm: ' + s);
});
await T('review stays private on published pages', async () => {
  const ws = await (await c.request.get(B + '/api/workspace')).json(); const h = ws.handle; A(ws.state.projects.some((x) => x.analysis.review), 'review saved');
  await p.goto(B + '/app/portfolio'); await p.getByRole('button', { name: 'Taskly', exact: true }).click(); await p.getByRole('button', { name: 'Publish this page' }).click(); await p.waitForTimeout(1500);
  const [c2] = [await b.newContext()]; const q = await c2.newPage(); const r = await q.goto(`${B}/p/${h}/taskly`); A(r.status() === 200, 'published status ' + r.status()); /* In development, React adds debug copies of server reads (the raw stored document) to the page; production does not. Leave those out. */
  const html = (await q.content()).replace(/self\.__next_f\.push\(\[1,"\{\\"key\\":\\"ws:[\s\S]*?"\]\)/g, ''); A(!/Database queries are built|technical review|How to fix it/i.test(html), 'review leaked'); await c2.close();
});
console.log(`\n${pass} passed, ${fail} failed${errs.length ? '\npage errors: ' + errs.join(' | ') : ''}`); await b.close(); process.exit(fail ? 1 : 0);
