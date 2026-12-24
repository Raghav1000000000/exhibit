import { Suspense } from "react";
import { AuthForm } from "@/components/auth";
import { githubReady } from "@/lib/auth";
export const dynamic = "force-dynamic";
export const metadata = { title: "Create account" };
export default function P() { return <Suspense><AuthForm mode="up" github={githubReady} /></Suspense>; }
