import { Suspense } from "react";
import { AdminPage } from "@/components/app/admin"; export const metadata = { title: "Admin" }; export default function P() { return <Suspense><AdminPage /></Suspense>; }
