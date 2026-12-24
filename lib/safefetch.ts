import "server-only";
import dns from "dns";
import http from "http";
import https from "https";
import net from "net";
/* Fetches a public page. The address is checked at connection time, so a name cannot resolve to something private. */
const block = new net.BlockList();
for (const [a, n] of [["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24], ["192.88.99.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 4], ["240.0.0.0", 4]] as const) block.addSubnet(a, n, "ipv4");
const okIp = (ip: string) => (net.isIP(ip) === 4 ? !block.check(ip, "ipv4") : /^[23]/.test(ip) && !/^(2001:0?:|2001:db8|2002:|3fff:)/i.test(ip));
const lookup: net.LookupFunction = (host, opts, cb) => dns.lookup(host, { ...opts, all: true }, (e, list) => { if (e) return cb(e, "", 0); if (!list.length || list.some((x) => !okIp(x.address))) return cb(Object.assign(new Error("blocked"), { code: "EBLOCKED" }), "", 0); if ((opts as { all?: boolean }).all) (cb as unknown as (e: null, l: typeof list) => void)(null, list); else cb(null, list[0].address, list[0].family); });
export async function fetchPage(raw: string, hops = 0): Promise<{ url: string; html: string }> {
  if (hops > 3) throw new Error("The page redirects too many times.");
  let u: URL; try { u = new URL(raw); } catch { throw new Error("Enter a full web address."); }
  if (!/^https?:$/.test(u.protocol) || u.port || u.username || u.password) throw new Error("Only ordinary public web addresses can be read.");
  const bare = u.hostname.replace(/^\[|\]$/g, ""); if (net.isIP(bare) && !okIp(bare)) throw new Error("That address is not public.");
  const r = await new Promise<{ loc?: string; html?: string }>((ok, no) => {
    const req = (u.protocol === "https:" ? https : http).get(u, { lookup, agent: false, headers: { "User-Agent": "Mozilla/5.0 (compatible; PageReader/1.0)", Accept: "text/html", "Accept-Encoding": "identity" } }, (res) => {
      const c = res.statusCode ?? 0; if (c >= 300 && c < 400 && res.headers.location) { res.destroy(); return ok({ loc: new URL(res.headers.location, u).href }); }
      if (c !== 200) { res.destroy(); return no(new Error(`The site answered with an error (${c}).`)); }
      if (!/text\/html|xhtml/.test(res.headers["content-type"] ?? "")) { res.destroy(); return no(new Error("That address is not a web page.")); }
      const b: Buffer[] = []; let n = 0; res.on("data", (d: Buffer) => { n += d.length; if (n > 2_000_000) { res.destroy(); ok({ html: Buffer.concat(b).toString("utf8") }); } else b.push(d); }); res.on("end", () => ok({ html: Buffer.concat(b).toString("utf8") })); res.on("error", no);
    });
    const t = setTimeout(() => req.destroy(new Error("The site took too long to answer.")), 12_000); req.on("close", () => clearTimeout(t)); req.on("error", (e: NodeJS.ErrnoException) => no(e.code === "EBLOCKED" ? new Error("That address is not public.") : e.code ? new Error("The site could not be reached.") : e));
  });
  return r.loc ? fetchPage(r.loc, hops + 1) : { url: u.href, html: r.html ?? "" };
}
