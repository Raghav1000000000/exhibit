# Exhibit: technical requirements and plan to scale

Written 26 November 2026, from the code as it is today.

**Summary.** The product is complete enough for real users. The way it stores data is not: everything lives in files on one machine, which most hosts wipe, and several safety features are missing. About three weeks of focused work (one developer) gets it to a safe public launch for the first few thousand users. After that, growth is handled in two more stages, each started by a measurable trigger, not by a date.

---

## 1. How it works today

| Part | How it works now | Fine until |
| --- | --- | --- |
| App | One Next.js 15 server process | One machine |
| Project analysis | Runs in the user's own browser. GitHub files are fetched by the browser, not the server | Any number of users. This is the cheapest part to scale |
| Website reading | On the server, protected against reaching internal addresses, 30 pages an hour per account | Thousands of users |
| Accounts | `users.json`, rewritten in full on every sign-up | A few thousand accounts |
| Everything else | One JSON file per record in `.data/docs` | One machine with a disk that is kept |
| Saving work | The whole workspace is sent on every edit (after 0.6 s), up to 12 MB | Small workspaces. Screenshots make it heavy |
| Screenshots | Stored as text inside the workspace, about 100–300 KB each | A few images per user |
| Limits and locks | Kept in the server's memory | One server process |
| Chat | Each open chat asks for new messages every 4 seconds | A few hundred open chats at once |
| Admin overview | Reads every stored file | A few thousand accounts |
| Payments | Razorpay, verified on the server and by webhook. Mentor payouts are recorded by hand | Low volume |

Measured: a project without images is 5–20 KB of saved data. The landing page loads about 250 KB of JavaScript.

## 2. What blocks a public launch

In order of risk.

1. **Data would be lost.** Vercel, Netlify and similar hosts do not keep files written by the app. Every account and project would disappear on the next deploy.
2. **Known security issues in dependencies.** `npm audit` reports one critical issue (`next-auth` 4.24.11), one high (`postcss`, inside Next.js) and one moderate (`uuid`).
3. **No account recovery.** A user who forgets their password is locked out for good. Email addresses are never verified.
4. **No email at all.** Mentors do not hear about new pitches, and nobody hears about replies or bookings unless they open the site.
5. **No self-service data rights.** Users cannot delete their own account or download their data. Admins can delete accounts.
6. **No legal pages.** There is no privacy policy, terms, or refund and cancellation policy, all of which are needed before taking payments. India's Digital Personal Data Protection Act 2023 applies to personal data of users in India.
7. **Tests are not in the project.** The 86 browser tests live in a temporary folder on this computer. Copies are in `tests/e2e` (see section 7).
8. **Screenshots inside saved data.** One user with many images makes every save slow, and the 12 MB limit is reached quickly.

## 3. Requirements

### Must have before launch
| Area | Requirement |
| --- | --- |
| Storage | Managed Postgres with daily backups and point-in-time restore |
| Files | Screenshots and photos in object storage, uploaded directly from the browser, served through a CDN |
| Accounts | Email verification, password reset, sign-out of all devices, GitHub sign-in switched on |
| Account control | Self-service delete and data download. Disabling an account takes effect at once (it does today) |
| Email | Sent for: new pitch, reply, proposal, booking, cancellation, reader note (with a daily digest option), password reset |
| Security | Dependencies patched; security headers (CSP, HSTS, frame-ancestors); rate limits shared across servers; admin actions logged |
| Payments | Razorpay live keys, webhook set, refund and cancellation policy page, a way to pay mentors |
| Legal | Privacy policy, terms, payment and refund policy, contact address, consent for marketing email (separate and optional) |
| Operations | Error tracking, uptime checks, logs kept for 30 days, a staging copy of the site |

### Performance targets
| Measure | Target |
| --- | --- |
| Public page (portfolio, project, mentor) | First content under 1.5 s on a mid-range phone in India on 4G |
| Workspace save | Under 300 ms, without sending screenshots |
| API errors | Fewer than 1 in 1,000 requests |
| Availability | 99.5% a month at launch, 99.9% once paid sessions are common |
| Recovery | Lose at most 5 minutes of data; back within 4 hours |

## 4. Target architecture

| Piece | Choice | Why |
| --- | --- | --- |
| Hosting | Vercel, or a container host such as Render, Railway or Fly | Next.js runs as-is; staging and preview copies are built in |
| Database | Managed Postgres (Neon or Supabase) | Plain relational data; the double-booking rule becomes a database constraint |
| Files | Cloudflare R2 or Amazon S3, with a CDN | Takes images out of saved data |
| Shared memory | Redis (Upstash) | Rate limits and locks that work across servers |
| Email | Resend or Postmark | Delivery, templates, bounce handling |
| Background work | A queue such as Inngest, or Postgres-based jobs | Emails, refund retries, reminders, releasing held payouts |
| Live chat | Polling at launch; later Supabase Realtime, Ably or Pusher | Polling is fine for the first few hundred open chats |
| Errors and logs | Sentry, plus the host's logs | |
| Payments | Razorpay; later Razorpay Route for automatic mentor payouts | Already built for Razorpay |

Project analysis stays in the browser. It costs nothing on the server, and each user's own network takes the GitHub limit. Signing in with GitHub raises that limit from 60 to 5,000 requests an hour per user, and allows private repositories.

### Data model in Postgres
- **Accounts:** `users`, `oauth_accounts`, `sessions`, `email_tokens`, `admin_log`.
- **Work:** `projects` (analysis as JSONB), `drafts`, `profile`, `portfolio`, `jobs`, `events` (history), `files`.
- **Public side:** `handles`, `reader_notes`, `page_views_daily`.
- **Mentoring:** `mentors`, `connections`, `deals`, `messages`, `slots`, `reviews`, `payments`, `refunds`, `payouts`.
- **Double booking** is blocked by an exclusion constraint on `slots`, so two bookings for one mentor can never overlap, whatever the code does.
- **Saving changes** becomes per item (one draft, one project) instead of the whole workspace. That cuts save traffic by roughly 100 times for users with screenshots.

`lib/db.ts` and `lib/users.ts` are the only files that touch storage. Replacing them keeps the rest of the app unchanged.

## 5. Stages, each with a trigger

### Stage 1: launch (up to about 5,000 accounts)
Everything in section 6. One region (Mumbai, if most users are in India), one app instance, a small Postgres instance, R2 for files.

### Stage 2: growth (start when any one is true)
Triggers: more than 300 people online at once; more than 500 open chats; database CPU above 60% for an hour; more than 50 paid sessions a week.
- Live chat through a real-time service instead of polling.
- Cache public pages at the edge and refresh them when published.
- Background queue for all email and payment follow-ups.
- Razorpay Route for automatic mentor payouts.
- Search for mentors and portfolios using Postgres full-text search.
- Admin queries backed by summary tables instead of live counts.

### Stage 3: scale (start when any one is true)
Triggers: more than 50,000 monthly active users; database above 50 GB; more than 2,000 paid sessions a month.
- Read replica for public pages and admin.
- A dedicated search service, if Postgres search becomes slow.
- Product analytics through an event pipeline, not page counts.
- Moderation tools: reports, a review queue for new mentors, spam scoring for reader notes.
- Tax invoices, GST handling and payout statements. Check the payment and tax obligations with an accountant before reaching this volume.

## 6. Launch plan

Effort for one developer, in working days. Steps 1–2 come first; most of the others can overlap.

| # | Step | Days | Done when |
| --- | --- | --- | --- |
| 1 | Patch dependencies (`next-auth` to the latest 4.24 release, then Next.js), add security headers | 0.5 | `npm audit` reports no critical or high issues |
| 2 | Clean up the copied tests and run them on every push (GitHub Actions) | 1 | Every change is tested automatically |
| 3 | Postgres behind `lib/db.ts` and `lib/users.ts`, plus a script that moves existing `.data` across | 4 | **Built 5 December 2026** (`npm run db:setup`); the mentor and tech review tests pass against Postgres. Left: create the hosted database, run the older suites against it, and confirm data survives a redeploy |
| 4 | Screenshots and photos to R2, saves sent per item | 2 | Saving with 10 screenshots takes under 300 ms |
| 5 | Email: verification, password reset, mentoring and reader-note notices | 3 | A forgotten password can be recovered; a mentor gets an email for a pitch |
| 6 | Redis rate limits and locks | 0.5 | Two app instances give the same limits |
| 7 | Self-service delete and download, privacy, terms and refund pages | 2 | A user can leave and take their data |
| 8 | Deploy: domain, environment keys, GitHub app, Razorpay live keys and webhook | 1.5 | A real ₹100 session is booked, refunded and logged |
| 9 | Error tracking, uptime checks, backup restore tested once | 1 | A restore from backup has actually been done |

**About 15–16 working days.** Steps 3 and 4 carry the most risk; keep a staging copy of the site and move a copy of the data first.

## 7. What was checked for this plan

- 85 of 86 browser tests passed on the current build. The one failure is an old mentor test that expects an empty mentor list, which the test mentors now fill.
- A crawler opened 61 public and 34 signed-in pages and followed every link: no broken links, no page errors.
- Sizes and dependency issues above were measured on this copy today.
- Test scripts are copied into `tests/e2e`. They still use fixed local paths and need tidying in step 2. Three fixtures (`bk.zip`, `shot.png`, `notes.md`) were not copied.
