/** @type {import('next').NextConfig} */
// Serverless now: the claim system needs API routes (ledger, auth, payouts).
export default { trailingSlash: true, images: { unoptimized: true }, reactStrictMode: true };
