import Link from "next/link";
export const metadata = { title: "Mentoring on Exhibit" };
/* Self sign-up for mentors is switched off for now: an admin makes an account a mentor in /app/admin.
   The previous sign-up form is still in components/mentors.tsx (Join) for when it is switched back on. */
export default function P() {
  return <main className="px-5 md:px-10 lg:px-14 py-16 min-h-[70vh] max-w-[860px]">
    <h1 className="display text-[clamp(40px,6vw,84px)]">Mentors are invited for now.</h1>
    <p className="mt-6 text-[17px] text-graphite max-w-[56ch]">The Exhibit team adds each mentor, so every person in the directory has been checked. If you would like to mentor, get in touch with the team.</p>
    <div className="mt-8 flex flex-wrap gap-3"><Link href="/mentors" className="inline-flex items-center h-11 px-5 bg-mark border border-mark font-medium hover:bg-ink hover:text-mark">Find a mentor</Link><Link href="/" className="inline-flex items-center h-11 px-5 border border-ink hover:bg-ink hover:text-sheet">Home</Link></div>
  </main>;
}
