# Exhibit

Turns projects into documented, evidence-backed pages. Design rationale: `DESIGN.md`.

```
npm install
npm run dev
```
Copy `.env.example` to `.env.local` and set `NEXTAUTH_SECRET`. GitHub sign-in appears once both GitHub keys are set.

- `lib/analyze.ts` reads files and reports only what they contain. No AI service is used.
- `lib/intake.ts` fetches GitHub repositories and ZIPs in the browser. `lib/safefetch.ts` reads public pages on the server.
- `lib/db.ts` and `lib/users.ts` are the only files that touch storage: Postgres when `DATABASE_URL` is set, otherwise files under `.data/` (see Database).
- `lib/example.ts` is the only sample content, used on the landing page.

## Tech review
- `lib/review.ts` (`techReview`) runs inside `analyse()` for GitHub and ZIP imports and stores `analysis.review`. Fixed rules over the files only: nothing is run, no AI. Each check has an area, a level (fix, missing, improve, done well), what was found, why it matters, numbered fix steps, a glossary term and an exhibit tag.
- Areas: security, errors and reliability, performance, data and APIs, testing and code health, setup and deployment, accessibility, search and sharing, documentation. It also traces request flows (route, callers, data touched, sign-in, validation and error handling).
- Checks about code constructs run on a copy with comments and string contents blanked (`blank()`), so example text does not trigger them.
- `components/app/review.tsx` is the "Tech review" tab on a project. Downloads: Markdown (`reviewMarkdown`) and a printable HTML page (`reviewHtml`). The review is private: `strip()` removes it from published pages. Projects read before the review existed show a prompt to read them again.
- Add a check by calling `add(area, level, title, found, why, how, { learn, ex, files, effort })` in `techReview`; `tests/e2e/rv.mjs` covers the sample in `tests/e2e/fixtures/taskly.zip`.

## Profile, tracking and feedback
- `/app/profile`: details, contents, project tracker, feedback and history (`components/app/profile.tsx`). Automatic feedback is `review()` in `lib/profile.ts`: fixed rules over saved data, no AI.
- `publicProfile()` removes everything switched off before a page is sent to a visitor.
- `/api/feedback` takes private reader notes; `/api/view` counts page opens per day without storing anything about the visitor. Limits in `lib/limit.ts` are per server process. The client IP comes from proxy headers, so run behind a proxy that sets `x-real-ip` itself.

## Database
Exhibit stores JSON documents by key (table `docs`) and email accounts (table `users`). With `DATABASE_URL` in `.env.local` it uses Postgres; without it, the `.data` folder, which is fine on one computer but is wiped by most hosts on every deploy.

1. Create a free Postgres database (Neon or Supabase both work) and copy its connection string.
2. Add it to `.env.local`: `DATABASE_URL=postgres://...` (keep `?sslmode=require` if the provider adds it).
3. Run `npm run db:setup`: it creates the tables and copies anything already in `.data`. It never overwrites rows already in Postgres, so it is safe to run again; `npm run db:setup -- --check` only tests the connection.
4. Restart the app.

- Every write is a read-change-write inside a transaction holding a Postgres advisory lock on that key (10 second lock timeout), so two servers cannot overwrite each other. Public addresses are assigned under one lock, on the same connection.
- The scripts (`admin:add`, `admin:test`, `mentors:add`) use the same storage through `scripts/store.mjs`.
- The `.data` folder is left in place as a backup after copying.

## Mentors
- For now people cannot sign up as mentors. An admin makes an account a mentor in `/app/admin` → People → Manage → Make mentor (headline, topics, rate, chat or video). The profile starts unlisted; the mentor completes it (bio, availability, links) on their Mentor desk and lists it. Admins can also remove the mentor role (refused while the mentor has open or unsettled sessions). `/mentors/join` explains that mentors are invited; the old sign-up form (`Join` in `components/mentors.tsx`) is kept for later. `saveMentor` refuses accounts that are not mentors.
- Public: `/mentors`, `/mentors/[handle]`, `/mentors/join`. Workspace: `/app/mentor` (desk), `/app/sessions`, `/app/sessions/[id]` (chat, proposals, payment), `/app/admin` (accounts in `ADMIN_IDS`).
- All rules live in `lib/deals.ts`: sent, talking, agreed, booked, done (or declined, withdrawn, cancelled). Amounts are integers in the smallest currency unit, computed on the server by `priceOf()` and fixed when the offer is made.
- `lib/pay.ts` talks to Razorpay. Without keys only free sessions can be booked. A booking needs a valid signature and the provider's own confirmation; a payment that no longer matches is refunded. Set the webhook (`payment.captured`) so a closed tab cannot lose a payment.
- Payouts are not automatic: `/app/admin` lists what is owed and records what you sent.
- Not included: identity checks, tax invoices, email alerts, terms and refund policy pages.

## Updating projects and job match
- `lib/read.ts` is the only reader; import and update both use it. `lib/update.ts` merges a new reading: sections still equal to something Exhibit generated are refreshed, anything else is the person's and is kept. A statement left in kept text that the new files do not support becomes an unverified claim.
- `lib/match.ts` reads a pasted job post with a fixed skill list and compares it with import evidence. Four states: shown (found in files), close (same family), claimed (typed by the person only), not shown. It never changes wording. Extend `SKILLS` to recognise more.

## Guided writing and resume sections
- `lib/story.ts`: questions from evidence (`asks`), the person's answers joined as written (`compose`, `applyAnswers`). Answers survive updates; the source of a number stays private and marks it as partly supported.
- `lib/entry.ts`: the per-project resume section (Report Studio, "Resume section"): line checks, lines offered from the story, copy as plain text or LaTeX.

## Admin
`/app/admin` (accounts in `ADMIN_IDS`): overview, people (disable, enable, delete), mentors and money. Make yourself an admin with `npm run admin:add -- you@example.com`, then restart. For local testing, `npm run admin:test` adds `admin@exhibit.test` with the password in `scripts/test-admin.mjs` (`npm run admin:test -- remove` takes it out); it refuses to run in production. Admins see counts, never the content of anyone's projects. Scaling plan: `docs/SCALING.md`.
