This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Lead capture configuration

The lead-capture endpoint uses the existing PostgreSQL database for an atomic
limit of 10 requests per 15-minute window. Apply pending migrations before
deploying with `npx prisma migrate deploy`.

Configure these server-only environment variables in each deployment:

- `LEAD_RATE_LIMIT_HASH_SECRET`: a randomly generated secret of at least 32
	characters. It HMAC-hashes rate-limit bucket identifiers so raw IP addresses
	are never stored. Keep the value consistent across instances and deployments.
- `LEAD_RATE_LIMIT_IP_HEADER`: the name of a header set and overwritten by the
	trusted ingress/proxy with one client IP address (for example, a provider's
	verified client-IP header). Configure the proxy to strip any incoming copy of
	that header. Do not point this at a header that clients can supply. If unset
	or invalid, requests share a single global bucket rather than trusting an
	unverified IP header.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
