import type { NextAuthConfig } from "next-auth"

const AUTH_SESSION_VERSION = process.env.AUTH_SESSION_VERSION || "v1_bo2_digital"
const baseSecret =
  process.env.AUTH_SECRET ||
  process.env.NEXTAUTH_SECRET ||
  "bo2-digital-aio-secret-key-replace-in-production-32chars"
const useSecureCookies =
  process.env.NODE_ENV === "production" && !process.env.NEXTAUTH_URL?.startsWith("http://")

export const authConfig = {
  secret: `${baseSecret}_${AUTH_SESSION_VERSION}`,
  trustHost: true,
  cookies: {
    sessionToken: {
      name: "bo2d.session-token",
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: useSecureCookies,
      },
    },
    callbackUrl: {
      name: "bo2d.callback-url",
      options: {
        sameSite: "lax",
        path: "/",
        secure: useSecureCookies,
      },
    },
    csrfToken: {
      name: "bo2d.csrf-token",
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: useSecureCookies,
      },
    },
  },
  providers: [],
  pages: {
    signIn: "/login",
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id
        token.role = user.role
        token.department = user.department
        token.modules = user.modules
        token.signatureUrl = user.signatureUrl
      }
      return token
    },
    async session({ session, token }) {
      if (token && session.user) {
        session.user.id = token.id as string
        session.user.role = token.role as string
        session.user.department = (token.department as string) || null
        session.user.modules = (token.modules as string[]) || []
        session.user.signatureUrl = (token.signatureUrl as string) || null
      }
      return session
    },
  },
  session: { strategy: "jwt" },
} satisfies NextAuthConfig
