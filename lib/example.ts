import type { Project } from "./data";
/* The only sample content in the product. Used on the public landing page, always labelled as an example. */
const same = (s: string, more = "") => ({ plain: s, confident: s, technical: s, more });
export const EXAMPLE: Project = {
  id: "example", title: "Shelfmark", short: "Shelfmark", category: "Software application", blurb: "A lending desk for small libraries. Readers reserve books and staff see every request.", stack: ["Next.js", "TypeScript", "Postgres"], source: "GitHub repository", updated: "Example", tint: "#245C54", year: "2026", role: "Design and development",
  readiness: { Story: 2, Stack: 2, Architecture: 2, Evidence: 2, Screens: 2, Page: 1 }, shots: ["ex-shelf", "ex-desk"],
  analysis: {
    purpose: "Let a small library lend books without a paper ledger.", audience: "Readers and library staff.", facts: [["Files read", "42"], ["Pages", "6"], ["API routes", "4"], ["Test files", "5"], ["Migrations", "3"]],
    tech: [{ name: "Next.js", ver: "15", role: "Pages and API routes", ex: "01" }, { name: "TypeScript", ver: "5", role: "Typed models" }, { name: "Postgres", role: "Books, loans and reservations", ex: "02" }, { name: "Vitest", role: "Loan rule tests", ex: "03" }],
    features: [{ title: "Reserve a book", body: "Readers hold a copy and join a queue when none are free.", ex: "01" }, { title: "Live desk", body: "Staff see new reservations as they arrive.", ex: "04" }, { title: "Loan rules", body: "Limits and due dates are checked before a loan is saved.", ex: "03" }, { title: "Safe returns", body: "Loan and stock change together in one transaction.", ex: "02" }],
    nodes: [{ id: "r", label: "Reader", sub: "/books", x: 14, y: 25, detail: "Search, reserve and view loans.", ex: "01" }, { id: "s", label: "Staff desk", sub: "/desk", x: 14, y: 75, detail: "Approve, lend and return.", ex: "04" }, { id: "api", label: "Loan rules", sub: "lib/loans", x: 46, y: 25, detail: "Checks limits before writing.", ex: "03" }, { id: "db", label: "Postgres", sub: "3 tables", x: 78, y: 25, detail: "Books, loans, reservations.", ex: "02" }, { id: "ev", label: "Events", sub: "stream", x: 78, y: 75, detail: "Pushes changes to the desk.", ex: "04" }],
    edges: [["r", "api", "reserve"], ["api", "db", "write"], ["db", "ev", "change"], ["ev", "s", "push"]],
    flows: [{ who: "Reader", steps: ["Finds a book", "Reserves it", "Collects it", "Returns it"] }, { who: "Staff", steps: ["Sees a request", "Approves it", "Records the return"] }],
    insights: [{ title: "Loan rules are separate and tested", body: "The rules can be read and checked without the interface.", ex: "03", kind: "good" }, { title: "The README leaves out the queue", body: "The most interesting behaviour is not described.", kind: "warn" }],
    quality: [{ title: "Returns use a transaction", body: "Stock and loan cannot disagree.", ex: "02", kind: "good" }, { title: "No rate limit on reservations", body: "One reader could hold many copies quickly.", ex: "01", kind: "risk" }],
    exhibits: [
      { id: "01", file: "app/api/reserve/route.ts", lines: "12–18", note: "Reservation route", code: "const copy = await freeCopy(bookId);\nif (!copy) {\n  return queue(readerId, bookId);\n}\nawait reserve(copy.id, readerId);" },
      { id: "02", file: "lib/returns.ts", lines: "8–14", note: "Return in one transaction", code: "await db.transaction(async (tx) => {\n  await tx.loans.close(loanId);\n  await tx.copies.release(copyId);\n});" },
      { id: "03", file: "tests/loans.test.ts", lines: "21–25", note: "Loan limit test", code: "it('stops at five loans', () => {\n  const r = readerWith(5);\n  expect(canBorrow(r)).toBe(false);\n});" },
      { id: "04", file: "app/desk/page.tsx", lines: "30–34", note: "Live desk", code: "const feed = new EventSource('/api/desk');\nfeed.onmessage = (e) =>\n  setRequests(merge(e.data));" }],
    files: ["app/api/reserve/route.ts", "lib/returns.ts", "tests/loans.test.ts", "app/desk/page.tsx"],
  },
  text: {
    summary: same("Shelfmark is a lending desk for small libraries, where every return runs in one transaction."),
    problem: same("Small libraries often track loans on paper, so nobody can tell which copies are free."),
    approach: same("Every copy has one state, and loan rules are kept apart from the interface."),
    engineering: same("Returns run in one transaction, so stock and loans cannot disagree. The loan rules are covered by tests."),
    outcome: same("The lending loop works from reservation to return."),
    bullets: same("Built a lending system for readers and library staff\nKept stock and loans consistent with one transaction\nCovered the loan rules with tests"),
  },
  claims: [{ id: "c1", phrases: ["one transaction"], status: "verified", ex: ["02"], why: "" }],
};
