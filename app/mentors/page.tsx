import { Directory } from "@/components/mentors";
import { directory } from "@/lib/deals";
import { fees } from "@/lib/pay";
export const dynamic = "force-dynamic";
export const metadata = { title: "Mentors", description: "Find a mentor for your tech project, send a pitch and book a session." };
export default async function P() { return <Directory all={await directory()} fees={fees()} />; }
