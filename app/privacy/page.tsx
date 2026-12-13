import type { Metadata } from "next";
import { Legal } from "@/components/legal/Legal";
export const metadata: Metadata = { title: "Privacy", description: "What Exodiuspay stores and why." };
export default function Page() {
  return <Legal label="Privacy" title="Privacy policy" updated="7 December 2026" blocks={[
    ["Who we are", "Exodiuspay is a beta service that launches coins on pump.fun, routes their creator fees to an email address and lets the owner of that address claim them in SOL."],
    ["What we store", "For each coin: its name, ticker, description, image link, the recipient's email address, the launcher's public wallet address and the on-chain transaction ids. For each claim: the email address, the sign-in provider (Google or email link) and that provider's stable account id, the destination wallet address and the payout transaction id. We also keep signed records (receipts) of launches, fee credits and payouts."],
    ["Google sign-in", "When you sign in with Google we receive your email address, name and Google account id. We use them only to confirm that you own the address the fees were sent to and to bind your claim to your account. We do not access your Gmail, contacts or any other Google data."],
    ["Email sign-in links", "If you claim with an email link, we send one email containing a sign-in link that expires after 15 minutes. Emails are delivered by our email provider."],
    ["What is public", "Coin details and on-chain transactions are public by nature. On Exodiuspay, recipient email addresses are only shown masked (for example n•••@gmail.com). Signed receipts are publicly verifiable but do not contain full email addresses."],
    ["What we never get", "Private keys of wallets created for you in your browser stay in your browser. We do not sell or share personal data for advertising."],
    ["Service providers", "Hosting by Vercel, database by Supabase, Solana access by Helius, sign-in by Google, email delivery by our email provider. They process data only to run Exodiuspay."],
    ["Deletion", "You can ask us to delete your claim data at any time. On-chain transactions cannot be deleted by anyone. Contact us through our X account."],
  ]} />;
}
