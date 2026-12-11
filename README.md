This is a [Next.js](https://nextjs.org/) project bootstrapped with [`create-next-app`](https://github.com/vercel/next.js/tree/canary/packages/create-next-app).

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

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/basic-features/font-optimization) to automatically optimize and load Inter, a custom Google Font.

## Password reset setup

Password reset emails are sent by Supabase and need this setup in the Supabase dashboard:

1. **Email template:** in the "Reset Password" template, point the link at:

   ```
   {{ .SiteURL }}/reset-password?token_hash={{ .TokenHash }}
   ```

   Don't use the default `{{ .ConfirmationURL }}`. It only works in the browser that requested the reset, and `/reset-password` doesn't support it.
2. **Site URL:** set it to the address of this app, without a trailing slash. Each Supabase project has one Site URL, so local and production need separate projects, or a temporary Site URL change while testing.
3. **Custom SMTP:** configure it before launch. Supabase's built-in mailer is heavily rate-limited and meant for testing.

## Browser tests

The Playwright tests run this app against the real Go service and a throwaway Postgres database. Only Supabase is faked. They never use your `.env` settings.

You need Docker running, Go installed, and `restpad-service` checked out next to this repo. Then:

```bash
npx playwright install chromium   # first time only
npm run test:e2e
npm run test:e2e -- first-login   # only the matching files
```

The tests use ports 3100 to 3103. To run two checkouts at once, give one of them a different first port with `E2E_PORT`:

```bash
E2E_PORT=3300 npm run test:e2e              # bash
$env:E2E_PORT=3300; npm run test:e2e        # PowerShell
```

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js/) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/deployment) for more details.
