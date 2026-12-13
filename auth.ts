import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import Apple from "next-auth/providers/apple";
import Credentials from "next-auth/providers/credentials";
import { readLinkToken } from "@/lib/server/magic";

// Recipients prove they own the address the fees were sent to:
//  · Google — Gmail addresses, verified by Google
//  · email link — any address (iCloud, Outlook, …): a 15-minute link sent to it
//  · Apple — optional, only if AUTH_APPLE_ID is configured
// Claims bind to the provider's stable id (Google/Apple) or the address itself (email link).

declare module "next-auth" {
  interface Session { provider?: "google" | "apple" | "email"; providerSub?: string; emailVerified?: boolean }
}

// Env values pasted from a phone can carry line breaks or spaces; strip them.
const clean = (v?: string) => (v || "").replace(/\s+/g, "");

const providers = [
  Google({ clientId: clean(process.env.AUTH_GOOGLE_ID), clientSecret: clean(process.env.AUTH_GOOGLE_SECRET) }),
  Credentials({
    id: "email-link",
    credentials: { token: {} },
    async authorize(c) {
      try { const email = await readLinkToken(String(c?.token || "")); return { id: `email:${email}`, email }; } catch { return null; }
    },
  }),
  ...(process.env.AUTH_APPLE_ID ? [Apple] : []),
];

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers,
  session: { strategy: "jwt", maxAge: 60 * 60 },
  callbacks: {
    jwt({ token, account, profile, user }) {
      if (account) {
        if (account.provider === "email-link") {
          token.provider = "email"; token.providerSub = user?.email?.toLowerCase(); token.emailVerified = true;
        } else {
          token.provider = account.provider;
          token.providerSub = account.providerAccountId;
          const v = (profile as { email_verified?: boolean | string } | undefined)?.email_verified;
          token.emailVerified = v === true || v === "true";
        }
      }
      return token;
    },
    session({ session, token }) {
      session.provider = token.provider as "google" | "apple" | "email";
      session.providerSub = token.providerSub as string;
      session.emailVerified = token.emailVerified as boolean;
      return session;
    },
  },
});
