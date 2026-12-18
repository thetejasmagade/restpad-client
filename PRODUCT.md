# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Three audiences, weighted equally for now:

- **Frontend and mobile developers blocked on a backend.** They need a working REST API today because the real one isn't ready, and they want to keep building screens against something that behaves like production.
- **Learners and students.** People practising fetch, CRUD and API keys in React or plain JavaScript who need a real API without building or hosting a backend.
- **Indie hackers prototyping.** Solo builders shipping MVPs and demos who want a hosted backend they don't have to run.

The shared job: get from "I need an API shaped like this" to a working URL their code can call, then keep using it while they build.

## Product Purpose

RestPad.io lets a developer design a Mock API by choosing Columns and realistic datatypes, preview sample records, and generate a hosted REST API with a URL, an API Key and copy-ready sample requests. Tagline in the app: "Mock your APIs in seconds, ship your frontend sooner."

Success means a user makes their first successful call within minutes of signing up, and keeps the Mock API in their project because it behaves like a real backend.

Long term, Mock APIs are the first service of a wider developer cloud on one account (object storage, cron job runner, load balancing and more).

## Positioning

- **Real persistence.** POST, PUT, PATCH and DELETE change the data and the changes are kept, unlike static fixture services such as JSONPlaceholder.
- **Secure by default.** Every Mock API has its own API Key and Allowed Domains, so it is safe to call from a deployed frontend.
- **Seconds to first call.** Columns with realistic datatypes, an instant preview, then a URL with sample requests in eight languages.
- **Grows into a developer cloud.** One account and one place for the services a small project needs, starting with Mock APIs.

## Operating Context

Users work with RestPad next to their editor and browser dev tools. They copy the URL, API Key and a sample request into their own frontend, then return to the Services page to manage, edit, regenerate keys for or delete their Mock APIs.

## Capabilities and Constraints

- Sign up, sign in, Password Reset and Password Change through Supabase Auth.
- API Builder: up to 20 Columns, each with a title, a generated key and one of 47 datatypes. The preview shows 20 sample records.
- A Mock API has a 5-character id in its URL, one API Key, and Allowed Domains (`*` allows every website). Endpoints: list (with `_page`, `_limit` and column filters), create, get, replace, update and delete records.
- Navigation is organised by Service: Dashboard and All services, then a Services group (Mock APIs live; Object Storage, Cron Jobs and Load Balancer planned) and an Account group (Billing, Usage and Settings live; Team, Support planned).
- Mock APIs (`/app/mock-apis`) lists Mock APIs with edit, regenerate key, delete, endpoints, and sample requests in JavaScript, cURL, Python, Java, Go, PHP, Ruby and C#. The API Builder lives inside it at `/app/mock-apis/new`.
- All services (`/app/services`) lists every Service, live or planned.
- Global search (top bar, or Ctrl+K / ⌘K) finds pages, Mock APIs (by name, id, path or column) and planned Services.
- Profile and settings: name, plan usage, Password Change, sign out here or everywhere.
- Limits per owner: 5 Mock APIs, 20 Columns and 1,000 records per Mock API.
- Plans: Free ($0: 5 Mock APIs, 20 columns, 1,000 records), Starter ($5 a month: 25, 50, 10,000) and Premium ($15 a month: 100, 100, 100,000). Columns and records are per Mock API. The service holds the limits and the app reads them; see restpad-service `docs/plans.md`.
- Billing (`/app/billing`) compares the plans and marks yours. Paid plans can't be bought in the app yet: someone running RestPad moves people between plans by hand.
- Usage (`/app/usage`): calls per day over the last 30 days (UTC), calls and errors per Mock API, and records and columns against the plan's limits. Only calls that pass the API Key and Allowed Domain checks count; a 4xx or 5xx answer counts as an error.
- Team and Support are placeholders in the sidebar with no product decided yet.
- Stack: Next.js 14 app router, Tailwind, shadcn/ui, hosted on Netlify; Go service on Render with Postgres.
- Terminology follows `GLOSSARY.md` (Mock API, Column, Allowed Domain, API Key, Password Reset, Password Change).

## Brand Commitments

- The name **RestPad.io** and the 💥 mark are settled.
- Voice: short, plain, friendly English for developers. No hype or marketing jargon inside the app.

## Evidence on Hand

- No testimonials, customer logos, usage numbers, case studies or press exist. Do not invent any.
- No payments exist yet. Do not add checkout, payment methods or invoices without a decision on the payment provider.
- The working product itself (API Builder, generated Mock APIs, sample requests) is the only real demo material.

## Product Principles

1. **First call fast.** Every step between sign-up and a successful request should earn its place.
2. **Behave like a real backend.** Data persists and errors are honest, so code written against RestPad keeps working against production.
3. **Safe by default.** Keys and Allowed Domains are part of every Mock API, explained plainly, never optional extras.
4. **Generous free plan.** The FREE plan stays genuinely useful, not a crippled trial.
5. **One platform, one account.** New services should feel like part of the same product, not bolt-ons.

## Accessibility & Inclusion

Meet WCAG 2.2 AA: full keyboard use, visible focus, screen-reader labels and live regions for results, sufficient contrast, and respect for reduced motion.
