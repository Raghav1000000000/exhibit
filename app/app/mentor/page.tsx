import { Suspense } from "react";
import { MentorDesk } from "@/components/app/desk"; export const metadata = { title: "Mentor desk" }; export default function P() { return <Suspense><MentorDesk /></Suspense>; }
