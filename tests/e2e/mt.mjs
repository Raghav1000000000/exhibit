/* Mentors are made by an admin: no self sign-up, admin makes and removes mentors, the mentor gets a desk and can list.
     node mt.mjs [base url]      default http://localhost:3210; needs the test admin (npm run admin:test) */
import { chromium } from 'playwright-core';
const B = process.argv[2] || 'http://localhost:3210';
const b = await chromium.launch({ channel: 'msedge' });
const ctx = async () => { const c = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' }); const p = await c.newPage(); p.setDefaultTimeout(60000); return [c, p]; };
let pass = 0, fail = 0; const T = async (n, f) => { try { await f(); pass++; console.log('ok  ', n); } catch (e) { fail++; console.log('FAIL', n, e.message.split('\n')[0]); } };
const A = (x, m) => { if (!x) throw Error(m); };
const NAME = `Mina Mentor ${Date.now() % 100000}`;
const [uc, u] = await ctx(); const [ac, a] = await ctx();
const nav = async () => (await u.locator('nav[aria-label="Workspace"]').first().innerText());

await T('a new user cannot become a mentor', async () => {
  await u.goto(B + '/signup'); await u.waitForTimeout(800); await u.locator('#a-name').fill(NAME); await u.locator('#a-email').fill(`mm${Date.now()}@example.test`); await u.locator('#a-pw').fill('correct-horse-9'); await u.getByRole('button', { name: 'Create account' }).click(); await u.waitForURL(/\/app$/);
  await u.waitForTimeout(1000); A(!/Mentor desk/.test(await nav()), 'menu shows Mentor desk');
  await u.goto(B + '/app/mentor'); await u.getByText('Mentors are added by the Exhibit team for now.').waitFor();
  const r = await uc.request.put(B + '/api/mentor', { data: { headline: 'I would like to mentor people', bio: 'x'.repeat(100), topics: ['Data'], formats: ['chat'], days: [1], rate: 0, live: true } }); A(r.status() === 403, 'PUT status ' + r.status());
});
await T('sign-up links are gone', async () => {
  await u.goto(B + '/mentors'); await u.waitForTimeout(800); A(!(await u.getByText('Become a mentor').count()), 'Become a mentor on directory');
  await u.goto(B + '/mentors/join'); await u.getByText('Mentors are invited for now.').waitFor();
  await u.goto(B + '/'); await u.waitForTimeout(1500); A(!(await u.getByRole('link', { name: 'Become a mentor' }).count()), 'footer link');
});
await T('admin makes the account a mentor', async () => {
  await a.goto(B + '/signin'); await a.waitForTimeout(800);
  const s = await a.evaluate(async () => { const t = await fetch('/api/auth/csrf').then((r) => r.json()); return (await fetch('/api/auth/callback/credentials', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ csrfToken: t.csrfToken, email: 'admin@exhibit.test', password: 'admin123', json: 'true' }) })).status; }); A(s === 200, 'admin sign-in ' + s);
  await a.goto(B + '/app/admin?tab=people'); await a.locator('#adm-q').fill(NAME); await a.getByRole('button', { name: 'Manage' }).first().click();
  await a.getByRole('button', { name: 'Make mentor' }).click(); await a.getByRole('button', { name: 'Make mentor' }).last().click(); await a.getByText('Write a headline of at least 10 characters.').waitFor();
  await a.getByLabel('Headline').fill('Data engineer: pipelines and dashboards'); await a.getByText('Data', { exact: true }).click(); await a.getByLabel('Rate per hour (INR, 0 for free)').fill('500');
  await a.getByRole('button', { name: 'Make mentor' }).last().click(); await a.getByText(`${NAME} is now a mentor`).waitFor();
  await a.locator('#adm-q').fill(NAME); await a.waitForTimeout(800); A(/Mentor/.test(await a.locator('tbody').innerText()), 'mentor badge');
});
await T('the mentor gets a desk and can list', async () => {
  await u.goto(B + '/app'); await u.waitForTimeout(1500); A(/Mentor desk/.test(await nav()), 'menu missing Mentor desk');
  await u.goto(B + '/app/mentor'); await u.getByRole('tab', { name: /Pitches/ }).waitFor();
  const cur = await (await uc.request.get(B + '/api/mentor')).json(); A(cur.mentor.headline === 'Data engineer: pipelines and dashboards' && cur.mentor.rate === 500 && !cur.mentor.live, 'profile from admin: ' + JSON.stringify(cur.mentor).slice(0, 300));
  const r = await uc.request.put(B + '/api/mentor', { data: { ...cur.mentor, bio: 'I build data pipelines and dashboards for small teams, and I like helping people get their first project working end to end.', days: [1, 3], links: { github: '', linkedin: 'https://www.linkedin.com/in/example', website: '' }, live: true } });
  const j = await r.json(); A(r.status() === 200 && j.mentor.live, 'listing failed: ' + JSON.stringify(j).slice(0, 200));
  await u.goto(B + '/mentors'); await u.getByText(NAME).first().waitFor();
});
await T('admin removes the mentor role', async () => {
  await a.goto(B + '/app/admin?tab=people'); await a.locator('#adm-q').fill(NAME); await a.getByRole('button', { name: 'Manage' }).first().click();
  await a.getByRole('button', { name: 'Remove mentor role' }).click(); await a.getByRole('button', { name: 'Remove mentor role' }).last().click(); await a.getByText(`${NAME} is no longer a mentor`).waitFor();
  await u.goto(B + '/mentors'); await u.waitForTimeout(1000); A(!(await u.getByText(NAME).count()), 'still listed');
  await u.goto(B + '/app'); await u.waitForTimeout(1500); A(!/Mentor desk/.test(await nav()), 'menu still shows Mentor desk');
});
console.log(`\n${pass} passed, ${fail} failed`); await b.close(); process.exit(fail ? 1 : 0);
