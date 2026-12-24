import { withAuth } from "next-auth/middleware";
export default withAuth({ pages: { signIn: "/signin" }, callbacks: { authorized: ({ token }) => Boolean(token) } });
export const config = { matcher: ["/app/:path*"] };
