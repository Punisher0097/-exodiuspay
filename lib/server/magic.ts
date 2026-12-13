import "server-only";
import { SignJWT, jwtVerify } from "jose";

// Email login links: a short-lived signed token proves the person opened a
// link sent to that address. No database, no Apple developer account needed.
const key = () => new TextEncoder().encode(process.env.AUTH_SECRET || "");
export async function linkToken(email: string) {
  return new SignJWT({ email, purpose: "qpay-claim" }).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("15m").sign(key());
}
export async function readLinkToken(token: string) {
  const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"] });
  if (payload.purpose !== "qpay-claim" || typeof payload.email !== "string") throw new Error("Invalid link.");
  return payload.email;
}
const SUBJECT = "Your Exodiuspay sign-in link";
const text = (url: string) => `Someone may have sent you something on Exodiuspay.\n\nOpen this link within 15 minutes to sign in and see it:\n${url}\n\nIf you didn't ask for this, ignore this email.`;
const html = (url: string) => `<div style="font-family:-apple-system,Helvetica,Arial,sans-serif;background:#080809;color:#f5f5f7;padding:32px"><p style="font-size:20px;font-weight:600;margin:0 0 12px">Someone sent you something.</p><p style="color:#a1a1aa;margin:0 0 24px">Open the link within 15 minutes to sign in and see it.</p><a href="${url}" style="display:inline-block;background:#f5f5f7;color:#0b0b0c;padding:12px 20px;border-radius:12px;text-decoration:none;font-weight:600">Sign in to Exodiuspay</a><p style="color:#71717a;font-size:12px;margin-top:24px">If you didn't ask for this, ignore this email.</p></div>`;

// Two ways to send: Resend (needs your own domain) or a Gmail account via an
// app password (works today, no domain). Resend wins when both are set.
export async function sendLink(email: string, url: string) {
  const resend = (process.env.RESEND_API_KEY || "").replace(/\s+/g, ""), from = (process.env.EMAIL_FROM || "").replace(/\s*\n\s*/g, " ").trim();
  if (resend && from) {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST", headers: { Authorization: `Bearer ${resend}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: email, subject: SUBJECT, text: text(url), html: html(url) }),
    });
    if (!r.ok) throw new Error("The email could not be sent.");
    return;
  }
  const user = process.env.SMTP_USER, pass = process.env.SMTP_PASS?.replace(/\s+/g, "");
  if (user && pass) {
    const { createTransport } = await import("nodemailer");
    const t = createTransport({ host: process.env.SMTP_HOST || "smtp.gmail.com", port: 465, secure: true, auth: { user, pass } });
    try {
      await t.sendMail({ from: `"Exodiuspay" <${user}>`, to: email, subject: SUBJECT, text: text(url), html: html(url) });
    } catch {
      throw new Error("The email could not be sent.");
    }
    return;
  }
  throw new Error("Email sign-in isn't configured yet.");
}
