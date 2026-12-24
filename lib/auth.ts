import "server-only";
import type { NextAuthOptions } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import GitHub from "next-auth/providers/github";
import { getDoc, updateDoc } from "./db";
import type { Connected } from "./mentor";
import { verifyUser } from "./users";
export const githubReady = Boolean(process.env.GITHUB_ID && process.env.GITHUB_SECRET);
export const authOptions: NextAuthOptions = {
  session: { strategy: "jwt", maxAge: 30 * 24 * 3600 },
  pages: { signIn: "/signin", error: "/signin" },
  providers: [
    ...(githubReady ? [GitHub({ clientId: process.env.GITHUB_ID!, clientSecret: process.env.GITHUB_SECRET! })] : []),
    Credentials({
      name: "Email", credentials: { email: {}, password: {} },
      async authorize(c) {
        if (!c?.email || !c.password || c.password.length > 200) return null;
        const u = await verifyUser(c.email, c.password);
        return u && !(await getDoc(`disabled:credentials:${u.id}`)) ? { id: u.id, email: u.email, name: u.name } : null;
      },
    }),
  ],
  callbacks: {
    async signIn({ user, account, profile }) { if (account && (await getDoc(`disabled:${account.provider}:${user.id}`))) return false; const l = (profile as { login?: string } | undefined)?.login; if (account?.provider === "github" && l) await updateDoc<Connected>(`connect:github:${user.id}`, (o) => ({ ...o, github: { login: l, url: `https://github.com/${l}` } })); return true; },
    jwt({ token, user, account }) { if (user && account) { token.uid = `${account.provider}:${user.id}`; token.via = account.provider; token.name = user.name ?? user.email?.split("@")[0] ?? "You"; } return token; },
    session({ session, token }) { if (session.user) Object.assign(session.user, { uid: token.uid, via: token.via }); return session; },
  },
};
