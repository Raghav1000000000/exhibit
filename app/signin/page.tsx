import { Suspense } from "react";
import { AuthForm } from "@/components/auth";
import { githubReady } from "@/lib/auth";
export const dynamic = "force-dynamic";
export const metadata = { title: "Sign in" };
export default function P() { return <Suspense><AuthForm mode="in" github={githubReady} /></Suspense>; }
