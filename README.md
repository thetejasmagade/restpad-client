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

## Cron Jobs

The Cron Jobs pages talk to a separate service, in `restpad-service/cron`. Set its address, ending in `/api/v1/`:

```
NEXT_PUBLIC_CRON_API_URL=http://127.0.0.1:8000/api/v1/
```

Without it, Cron Jobs show as coming soon and their pages can't load.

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

The Playwright tests run this app against the real Go service, the real Cron Jobs service and a throwaway Postgres database. Only Supabase is faked. They never use your `.env` settings.

You need Docker running, Go installed, and `restpad-service` checked out next to this repo, with the Cron Jobs service's packages installed (see `restpad-service/cron/README.md`: its `.venv` is used if there is one, otherwise `python3`, or set `CRON_PYTHON`). Then:

```bash
npx playwright install chromium   # first time only
npm run test:e2e
npm run test:e2e -- first-login   # only the matching files
```

The tests use ports 3100 to 3104. To run two checkouts at once, give one of them a different first port with `E2E_PORT`:

```bash
E2E_PORT=3300 npm run test:e2e              # bash
$env:E2E_PORT=3300; npm run test:e2e        # PowerShell
```

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js/) - your feedback and contributions are welcome!

## Deployment

The app is deployed on [Netlify](https://www.netlify.com/), which detects Next.js and builds it with `npm run build`. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in the Netlify site's environment variables.
