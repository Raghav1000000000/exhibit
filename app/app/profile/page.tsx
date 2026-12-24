import { Suspense } from "react";
import { ProfilePage } from "@/components/app/profile"; export const metadata = { title: "Profile" }; export default function P() { return <Suspense><ProfilePage /></Suspense>; }
