import type { ShotId } from "@/lib/data";
const T = ({ x, y, s = 11, c = "#1b1b1b", w = 400, a, children }: { x: number; y: number; s?: number; c?: string; w?: number; a?: "end" | "middle"; children: React.ReactNode }) => <text x={x} y={y} fontSize={s} fill={c} fontWeight={w} textAnchor={a} fontFamily="var(--f-code),Arial">{children}</text>;
const Shelf = () => <><rect width="480" height="320" fill="#EDF1EC" /><rect width="480" height="76" fill="#245C54" /><T x={26} y={38} s={22} c="#fff" w={700}>Shelfmark</T><T x={26} y={60} c="#CFE3DC">Find a book</T><rect x="300" y="22" width="154" height="32" fill="#fff" /><T x={312} y={43} c="#777">Title or author</T>
  {["Botany", "Rivers", "Maps", "Looms", "Tides", "Bridges", "Kites", "Soil"].map((n, i) => <g key={n} transform={`translate(${26 + (i % 4) * 110} ${94 + Math.floor(i / 4) * 112})`}><rect width="98" height="74" fill={["#C86B3C", "#2E6E8E", "#D8B24A", "#6B4E71", "#3F7D6B", "#A23E48", "#5C7FA3", "#8A6B4A"][i]} /><T x={10} y={42} s={15} c="#fff" w={600}>{n}</T><T x={0} y={94} c={i % 3 ? "#245C54" : "#8A4B12"}>{i % 3 ? "Available" : "2 waiting"}</T></g>)}</>;
const Desk = () => <><rect width="480" height="320" fill="#14302C" /><T x={24} y={38} s={18} c="#fff" w={700}>Desk</T><T x={456} y={38} a="end" c="#8FD3B6">Live</T>{[["Requested", "#E9C46A", ["Maps", "Tides"]], ["On loan", "#7FB7D6", ["Botany", "Soil"]], ["Due back", "#E98A6A", ["Looms"]]].map(([h, c, l], i) => <g key={h as string} transform={`translate(${24 + i * 148} 62)`}><T x={0} y={12} c={c as string} w={600} s={13}>{h as string}</T><rect y="20" width="136" height="2" fill={c as string} />{(l as string[]).map((b, j) => <g key={b} transform={`translate(0 ${34 + j * 92})`}><rect width="136" height="80" fill="#1F4741" /><T x={12} y={30} c="#fff" s={16} w={600}>{b}</T><T x={12} y={56} c="#A9CBC2">Copy {j + 1}</T></g>)}</g>)}</>;
const M: Record<string, [() => React.JSX.Element, string]> = { "ex-shelf": [Shelf, "Catalogue"], "ex-desk": [Desk, "Staff desk"] };
export const shotName = (id: ShotId) => M[id]?.[1] ?? "Screenshot";
export function Shot({ id, className, name }: { id?: ShotId; className?: string; name?: string }) {
  const cls = className ?? "block w-full h-auto";
  if (id && M[id]) { const [S, n] = M[id]; return <svg viewBox="0 0 480 320" role="img" aria-label={n} className={cls} preserveAspectRatio="xMidYMid slice"><S /></svg>; }
  // eslint-disable-next-line @next/next/no-img-element
  if (id) return <img src={id} alt={name ?? "Project screenshot"} className={cls + " object-cover object-top"} />;
  return null;
}
