import { Hero } from "@/components/landing/hero";
import { Nav, How, Intelligence } from "@/components/landing/sections";
import { Kinds } from "@/components/landing/kinds";
import { Mentoring } from "@/components/landing/mentor";
import { Problem, Create, Workspace, Final } from "@/components/landing/story";
export default function Page() { return <><Nav /><main className="overflow-x-clip"><Hero /><Problem /><How /><Kinds /><Intelligence /><Create /><Workspace /><Mentoring /></main><Final /></>; }
