// Generates the client secret (a signed JWT) that "Sign in with Apple" requires.
// Usage: node scripts/apple-secret.mjs <TEAM_ID> <KEY_ID> <SERVICES_ID> <path/to/AuthKey_XXXX.p8>
// Apple accepts it for at most 6 months: re-run and update AUTH_APPLE_SECRET before it expires.
import { readFileSync } from "node:fs";
import { SignJWT, importPKCS8 } from "jose";
const [teamId, keyId, clientId, p8] = process.argv.slice(2);
if (!p8) { console.error("usage: node scripts/apple-secret.mjs TEAM_ID KEY_ID SERVICES_ID AuthKey.p8"); process.exit(1); }
const key = await importPKCS8(readFileSync(p8, "utf8"), "ES256");
const now = Math.floor(Date.now() / 1000);
console.log(await new SignJWT({}).setProtectedHeader({ alg: "ES256", kid: keyId }).setIssuer(teamId).setIssuedAt(now)
  .setExpirationTime(now + 180 * 24 * 3600).setAudience("https://appleid.apple.com").setSubject(clientId).sign(key));
