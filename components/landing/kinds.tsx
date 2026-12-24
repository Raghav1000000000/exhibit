"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useInView, useReducedMotion } from "framer-motion";
import clsx from "clsx";
import { EASE, ExTag } from "@/components/ui";

const K: [name: string, file: string, code: string, finds: string[], says: string][] = [
  ["Web and back end", "app/api/reserve/route.ts", "export async function POST(req) {\n  const copy = await freeCopy(id);\n  if (!copy) return queue(id);\n}", ["Pages and endpoints", "Database and sign-in", "How the parts call each other"], "Built 4 API routes with Next.js and Postgres"],
  ["AI and machine learning", "train.ipynb", "df = pd.read_csv(\"leaves.csv\")\nmodel = RandomForestClassifier()\nmodel.fit(X_train, y_train)\n#> accuracy: 0.93", ["Datasets", "Models", "Results saved in the notebook"], "Built a RandomForestClassifier and recorded accuracy 0.93"],
  ["Mobile apps", "HomeScreen.kt", "@Composable\nfun HomeScreen(vm: HomeViewModel) {\n  LazyColumn {\n    items(vm.trips) { TripRow(it) }", ["Screens", "Device permissions", "Android, iOS, Flutter, React Native"], "Built 7 app screens with Jetpack Compose"],
  ["Games", "PlayerController.cs", "public class PlayerController\n  : MonoBehaviour {\n  void FixedUpdate() {\n    body.AddForce(input * speed);", ["Engine and version", "Scenes", "Gameplay scripts"], "Built a game with Unity, with 5 scenes and 18 gameplay scripts"],
  ["Hardware and robotics", "greenhouse.ino", "#include <DHT.h>\n#include <Servo.h>\nvoid setup() {\n  pinMode(FAN, OUTPUT);", ["Board and pins", "Sensors and motors", "ROS packages, circuits, Verilog"], "Programmed an esp32dev board with a temperature sensor and servo"],
  ["Command-line tools", "cmd/add.go", "var addCmd = &cobra.Command{\n  Use:   \"add\",\n  Short: \"Add a note\",\n}", ["Commands", "How it is installed", "Libraries and packages"], "Designed 3 commands: add, list and sync"],
  ["Cloud and infrastructure", "network/main.tf", "resource \"aws_vpc\" \"main\" {\n  cidr_block = var.cidr\n}\nresource \"aws_subnet\" \"a\" {", ["Cloud resources", "Kubernetes and services", "Pipelines"], "Defined 12 cloud resources in code for aws"],
  ["Blockchain", "contracts/Vault.sol", "contract Vault is Ownable {\n  mapping(address => uint)\n    public balances;\n  function deposit() external", ["Contracts", "Compiler version", "Contract tests"], "Wrote 3 smart contracts in Solidity"],
];
export function Kinds() {
  const [i, setI] = useState(0); const [auto, setAuto] = useState(true); const ref = useRef<HTMLDivElement>(null); const seen = useInView(ref, { amount: 0.5, once: true }); const rm = useReducedMotion(); const [name, file, code, finds, says] = K[i];
  useEffect(() => { if (!seen || !auto || rm) return; if (i === K.length - 1) { setAuto(false); return; } const t = setTimeout(() => setI(i + 1), 2300); return () => clearTimeout(t); }, [seen, auto, i, rm]);
  const pick = (n: number) => { setAuto(false); setI(n); };
  return <section id="kinds" className="border-t border-ink px-5 md:px-10 xl:px-14 py-20 lg:py-28 scroll-mt-16"><h2 className="display text-[clamp(44px,6vw,92px)] max-w-[11em]">Not only websites. Anything you build with code.</h2>
    <div ref={ref} className="mt-12 grid grid-cols-[minmax(0,1fr)] lg:grid-cols-12 gap-x-6 gap-y-8">
      <div role="tablist" aria-label="Project types" className="lg:col-span-4 flex lg:flex-col overflow-x-auto noscroll lg:border-t lg:border-ink max-lg:gap-2">{K.map(([n], k) => <button key={n} type="button" role="tab" aria-selected={k === i} onClick={() => pick(k)} onMouseEnter={() => window.matchMedia("(hover:hover)").matches && pick(k)} className={clsx("relative text-left shrink-0 [text-wrap:nowrap]! max-lg:border max-lg:border-ink px-3 h-12 lg:h-14 lg:border-b border-rule head text-[19px] lg:text-[23px]", k === i ? "text-ink" : "text-mute hover:text-ink")}>{k === i && <motion.span layoutId="kind" className="absolute inset-0 bg-mark" transition={{ duration: 0.35, ease: EASE }} />}<span className="relative">{n}</span></button>)}</div>
      <div className="lg:col-span-8 min-h-[440px]"><AnimatePresence mode="wait" initial={false}><motion.div key={name} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.3, ease: EASE }}>
        <div className="grid sm:grid-cols-[1.35fr_1fr] gap-x-8 gap-y-6"><div className="dark-room bg-room text-sheet"><div className="flex items-center justify-between border-b border-roomline px-4 py-3"><span className="mono">{file}</span><ExTag id="01" on /></div><pre className="mono p-5 leading-[1.8] overflow-x-auto thin min-h-[150px]">{code}</pre></div>
          <div><p className="text-[14px] text-mute mb-2">Exhibit looks for</p><ul>{finds.map((f, k) => <motion.li key={f} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.12 + k * 0.1, duration: 0.35, ease: EASE }} className="border-t border-rule py-2.5 font-medium">{f}</motion.li>)}</ul></div></div>
        <p className="mt-8 text-[14px] text-mute">And can draft</p><p className="head text-[clamp(26px,3.1vw,44px)] mt-2 max-w-[22em]"><motion.span className="mk" initial={{ backgroundSize: "0% 86%" }} animate={{ backgroundSize: "100% 86%" }} transition={{ duration: 0.6, delay: 0.35, ease: EASE }}>{says}</motion.span></p>
      </motion.div></AnimatePresence></div></div>
    <p className="mt-6 text-[14px] text-mute max-w-[62ch]">Design, research and business projects work too, from your screenshots, notes and own words.</p></section>;
}
