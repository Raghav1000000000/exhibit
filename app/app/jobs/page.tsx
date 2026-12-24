import { Suspense } from "react";
import { Jobs } from "@/components/app/jobs"; export const metadata = { title: "Job match" }; export default function P() { return <Suspense><Jobs /></Suspense>; }
