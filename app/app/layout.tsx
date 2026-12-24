import { Shell } from "@/components/app/shell";
export const metadata = { title: "Workspace" };
export default function L({ children }: { children: React.ReactNode }) { return <Shell>{children}</Shell>; }
