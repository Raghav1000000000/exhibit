import "server-only";
/* Proves that a mentor controls a GitHub or LinkedIn account. No tokens are kept. */
const P = {
  github: { id: process.env.GITHUB_ID, secret: process.env.GITHUB_SECRET, auth: "https://github.com/login/oauth/authorize", token: "https://github.com/login/oauth/access_token", me: "https://api.github.com/user", scope: "" },
  linkedin: { id: process.env.LINKEDIN_ID, secret: process.env.LINKEDIN_SECRET, auth: "https://www.linkedin.com/oauth/v2/authorization", token: "https://www.linkedin.com/oauth/v2/accessToken", me: "https://api.linkedin.com/v2/userinfo", scope: "openid profile" },
};
export type Who = keyof typeof P;
export const isWho = (p: string): p is Who => p === "github" || p === "linkedin";
export const provider = (p: Who) => (P[p].id && P[p].secret ? { ...P[p], id: P[p].id!, secret: P[p].secret! } : null);
export const connectable = () => ({ github: !!provider("github"), linkedin: !!provider("linkedin") });
export const base = () => process.env.NEXTAUTH_URL ?? "http://localhost:3210";
export const back = (p: Who) => `${base()}/api/connect/${p}/callback`;
