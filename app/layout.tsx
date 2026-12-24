import type { Metadata } from "next";
import { JetBrains_Mono, Newsreader } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/lib/store";
/* The whole interface is set in a code font. Published pages keep Newsreader. */
const m = JetBrains_Mono({ subsets: ["latin"], variable: "--f-code" });
const s = Newsreader({ subsets: ["latin"], style: ["normal", "italic"], axes: ["opsz"], variable: "--f-serif" });
export const metadata: Metadata = { title: { default: "Exhibit: project intelligence", template: "%s · Exhibit" }, description: "Exhibit reads your tech project and drafts your case study, resume section, technical report, slides and README." };
export default function Root({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={`${m.variable} ${s.variable}`}><body><StoreProvider>{children}</StoreProvider></body></html>;
}
