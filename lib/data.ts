export type Level = 0 | 1 | 2; // missing, partial, ready
export type Tone = "plain" | "confident" | "technical";
export type NKey = "summary" | "problem" | "approach" | "engineering" | "outcome" | "bullets";
export type FormatId = "resume" | "case" | "technical" | "overview" | "deck" | "readme";
export type ShotId = string; // data: image, or the key of a drawn example screen

export interface Exhibit { id: string; file: string; lines?: string; note: string; code: string }
export interface Claim { id: string; phrases: string[]; status: "verified" | "partial" | "unverified"; ex: string[]; why: string; softer?: [string, string] }
export interface Node { id: string; label: string; sub: string; x: number; y: number; detail: string; ex?: string }
export interface Finding { title: string; body: string; ex?: string; kind?: "good" | "warn" | "risk" }
export interface Analysis {
  purpose: string; audience: string; facts: [string, string][];
  tech: { name: string; role: string; ver?: string; ex?: string }[];
  features: Finding[]; nodes: Node[]; edges: [string, string, string][];
  flows: { who: string; steps: string[] }[];
  insights: Finding[]; quality: Finding[]; exhibits: Exhibit[]; files: string[];
  review?: Review;
}
/* Tech review: a technical check-up written for people who built something and want to know what they missed. */
export type ReviewArea = "Security" | "Errors and reliability" | "Performance" | "Data and APIs" | "Testing and code health" | "Accessibility" | "Search and sharing" | "Setup and deployment" | "Documentation";
export type ReviewLevel = "fix" | "improve" | "missing" | "good";
export interface ReviewCheck { id: string; area: ReviewArea; level: ReviewLevel; title: string; found: string; why: string; how: string[]; learn?: string; ex?: string; files?: string[]; effort?: "Quick fix" | "About an hour" | "Half a day or more" }
export interface ReviewFlow { method: string; path: string; file: string; ex?: string; callers: string[]; data: string[]; guards: { signIn: boolean; validation: boolean; errors: boolean } }
export interface Review { made: string; scope: string; stack: string[]; checks: ReviewCheck[]; flows: ReviewFlow[]; glossary: [string, string][]; partial: boolean }
export interface Project {
  id: string; title: string; short: string; category: string; blurb: string; stack: string[];
  source: string; updated: string; tint: string; year: string; role: string;
  readiness: Record<string, Level>; shots: ShotId[]; analysis: Analysis;
  text: Record<NKey, Record<Tone | "more", string>>; claims: Claim[]; origin?: { kind: string; ref?: string };
  own?: { blurb: string; problem: string; decision: string }; ownStack?: string[]; rev?: number; answers?: Record<string, string>; base?: { outcome: string }; // the person's own words, kept through updates
}

export const CRITERIA = ["Story", "Stack", "Architecture", "Evidence", "Screens", "Page"] as const;

export const FORMATS: { id: FormatId; name: string; use: string; sections: { key: NKey; label: string }[] }[] = [
  { id: "resume", name: "Resume section", use: "How this project goes in the Projects part of your resume", sections: [{ key: "bullets", label: "Lines" }, { key: "summary", label: "One line on what it is (optional)" }] },
  { id: "case", name: "Portfolio case study", use: "The full story, with figures", sections: [{ key: "summary", label: "Standfirst" }, { key: "problem", label: "The problem" }, { key: "approach", label: "The approach" }, { key: "engineering", label: "How it works" }, { key: "outcome", label: "Where it stands" }] },
  { id: "technical", name: "Technical report", use: "Architecture, decisions, limits", sections: [{ key: "summary", label: "Abstract" }, { key: "engineering", label: "System design" }, { key: "approach", label: "Design decisions" }, { key: "outcome", label: "Status and limits" }] },
  { id: "overview", name: "Project overview", use: "One page for anyone", sections: [{ key: "summary", label: "What it is" }, { key: "problem", label: "Why it exists" }, { key: "outcome", label: "Current state" }] },
  { id: "deck", name: "Presentation", use: "Five slides", sections: [{ key: "summary", label: "Opening" }, { key: "problem", label: "Problem" }, { key: "approach", label: "Approach" }, { key: "engineering", label: "Architecture" }, { key: "outcome", label: "Status" }] },
  { id: "readme", name: "README", use: "For the repository", sections: [{ key: "summary", label: "Introduction" }, { key: "engineering", label: "How it works" }, { key: "bullets", label: "Highlights" }, { key: "outcome", label: "Status" }] },
];

export const SOURCES = [
  { id: "github", name: "GitHub repository", hint: "Paste the link to a public repository.", gives: "Best evidence" },
  { id: "zip", name: "Upload a ZIP", hint: "Your source code. It is read in your browser and not uploaded.", gives: "Strong evidence" },
  { id: "url", name: "Website address", hint: "Reads the public page at that address.", gives: "Visible features" },
  { id: "design", name: "Designs or screenshots", hint: "PNG, JPG or WebP images.", gives: "Screens" },
  { id: "docs", name: "Documents", hint: "Markdown or plain text files.", gives: "Purpose and context" },
  { id: "manual", name: "Describe it yourself", hint: "A few short questions. No files needed.", gives: "Story only" },
] as const;
export const CATEGORIES = ["Software application", "Website", "Mobile application", "AI/ML project", "Data science", "Game", "Hardware or robotics", "Command-line tool or library", "Infrastructure", "UI/UX design", "Research", "Business/startup", "Other"];
export function publicOutcome(p: Project) { return p.text.outcome.plain; }
