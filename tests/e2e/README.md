# Browser tests (not tidied yet)

Copied as they were run during development. They drive the app on http://localhost:3210 with Microsoft Edge through `playwright-core`.

- `g` import and publishing, `u2` profile and reader notes, `j2` updates and job match, `r3` guided writing and resume sections, `m` mentors and payments (its sign-up steps predate admin-made mentors and now fail by design; make the mentor with `mt` steps first) (needs `fakepay.mjs` on port 3999 and the app started with `RAZORPAY_API=http://localhost:3999`), `ad` admin (two stages), `mt` mentors made by an admin (takes a base URL, needs the test admin), `rv` tech review (uses `fixtures/taskly.zip`, a small project with common mistakes, and `fixtures/demo.zip`; run from this folder), `crawl` every link.
- They expect fixture files in the working folder. `bk.zip`, `shot.png` and `notes.md` are not included; replace them with your own test files.
- To do (launch plan step 2): one runner, fixtures from `fixtures/`, no fixed paths, run in CI.
