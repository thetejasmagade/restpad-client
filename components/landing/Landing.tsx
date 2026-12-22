import { SERVICES } from "@/components/base/services";
import Link from "next/link";
import { LandingSampleRequest } from "./LandingSampleRequest";
import { TryColumns } from "./TryColumns";

/** A made-up Mock API id, in the service's own shape (5 of 0-9 and a-z). */
const SAMPLE_ID = "x7k2p";

const serviceOrigin = (): string => {
  try {
    return new URL(process.env.NEXT_PUBLIC_SERVER_API_URL ?? "").origin;
  } catch {
    return "https://restpad-service.onrender.com";
  }
};

const SIGN_UP = "/auth?mode=sign-up";

/** The Columns of the sample Mock API, matched line by line with its record. */
const PAIR: { title?: string; datatype?: string; line: string; match?: boolean }[] = [
  { line: "{" },
  { line: '  "id": 1,' },
  { title: "Full name", datatype: "Full name", line: '  "full_name": "Maya Patel",' },
  { title: "Email", datatype: "Email", line: '  "email": "maya.patel@example.com",', match: true },
  { title: "Signed up", datatype: "Date", line: '  "signed_up": "2026-03-14",' },
  { title: "Is admin", datatype: "Boolean", line: '  "is_admin": false' },
  { line: "}" },
];

const ENDPOINTS: [string, string, string][] = [
  ["GET", "/data", "List every record."],
  ["GET", "/data?_page=1&_limit=10", "One page: page 1, 10 records per page."],
  ["GET", "/data?is_admin=true", "Only records with this value. Combine columns and paging."],
  ["POST", "/data", "Create a record."],
  ["GET", "/data/{record_id}", "Get one record."],
  ["PUT", "/data/{record_id}", "Replace a record."],
  ["PATCH", "/data/{record_id}", "Change some columns of a record."],
  ["DELETE", "/data/{record_id}", "Delete a record."],
];

const PLANS = [
  { name: "Free", price: "$0", apis: "5", columns: "20", records: "1,000" },
  { name: "Starter", price: "$5 a month", apis: "25", columns: "50", records: "10,000" },
  { name: "Premium", price: "$15 a month", apis: "100", columns: "100", records: "100,000" },
];

export function Landing() {
  const origin = serviceOrigin();
  const url = `${origin}/${SAMPLE_ID}/data`;

  return (
    <div className="landing">
      <section className="ts-afterimage" aria-labelledby="landing-title">
        <nav className="menu" aria-label="Main">
          <Link href="/" rel="home" className="brand">
            <span aria-hidden="true">💥 </span>RestPad.io
          </Link>
          <a href="#services">Services</a>
          <a href="#plans">Plans</a>
          <Link href="/auth">Sign in</Link>
        </nav>

        <h1 className="title" id="landing-title">
          One account for your project&apos;s backend
        </h1>
        <p className="context">
          Start with Mock APIs: choose the columns your app needs and call a
          hosted REST API with sample records and an API Key. Object Storage,
          Cron Jobs and a Load Balancer are planned for the same account.
        </p>
        <div className="action">
          <Link className="ts-button" href={SIGN_UP}>
            <span>Create a Mock API</span>
          </Link>
          <p className="quiet">Free plan: 5 Mock APIs, 1,000 records each.</p>
        </div>

        <figure className="pair" aria-labelledby="pair-caption">
          <figcaption id="pair-caption" className="pair-caption">
            <span aria-hidden="true" />
            <span>
              Mock APIs, live now: your Columns, and a sample record from{" "}
              <code>GET /{SAMPLE_ID}/data</code>
            </span>
          </figcaption>
          {PAIR.map(({ title, datatype, line, match }) => (
            <div key={line} className={match ? "row match" : "row"}>
              <div className="source">
                {title && (
                  <>
                    {title}
                    {datatype !== title && <small>{datatype}</small>}
                  </>
                )}
              </div>
              <code className="result">{line}</code>
            </div>
          ))}
        </figure>
      </section>

      <div className="ts-flow">
        <section className="piece-services" id="services" aria-labelledby="services-title">
          <div className="context">
            <h2 className="heading-inline" id="services-title">
              Services
            </h2>
            <p>
              Each service runs under the same account and sign-in. Mock APIs
              work today. The others are planned and can&apos;t be used yet.
            </p>
          </div>
          <ul className="records services">
            {SERVICES.map(({ id, name, description, href }) => (
              <li key={id} className={href ? "live" : undefined}>
                <h3>{name}</h3>
                <p>{description}</p>
                {href ? (
                  <Link href={SIGN_UP}>Live now, start free</Link>
                ) : (
                  <span className="quiet">Planned</span>
                )}
              </li>
            ))}
          </ul>
        </section>

        <section className="piece-2" id="how-it-works" aria-labelledby="how-title">
          <div className="context">
            <h2 id="how-title" className="sr-only">
              How it works
            </h2>
            <p>
              Every Mock API gets its own URL and API Key. Copy a ready request
              into your app to make the first call.
            </p>
            <p>
              Sample requests come ready in JavaScript, cURL, Python, Java, Go,
              PHP, Ruby and C#. Each answer has <code>status</code> and{" "}
              <code>data</code>, or a <code>message</code> that says what to fix.
            </p>
          </div>
          <div className="work">
            <LandingSampleRequest url={url} />
          </div>
        </section>

        <section className="piece-3" aria-labelledby="try-title">
          <div className="work">
            <TryColumns />
          </div>
          <h2 className="heading" id="try-title">
            Choose from 47 datatypes
          </h2>
          <div className="action">
            <p className="quiet">
              The preview above runs in your browser. A real Mock API starts
              with 20 sample records and can have up to 20 columns on the Free
              plan.
            </p>
            <Link className="ts-button quiet-button" href={SIGN_UP}>
              Build your own
            </Link>
          </div>
        </section>

        <section className="piece-4" aria-labelledby="endpoints-title">
          <h2 className="heading" id="endpoints-title">
            Every Mock API answers these requests
          </h2>
          <div className="records">
            <ol className="endpoints">
              {ENDPOINTS.map(([method, path, description]) => (
                <li key={method + path}>
                  <span className="method">{method}</span>
                  <code>
                    /{SAMPLE_ID}
                    {path}
                  </code>
                  <span>{description}</span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="piece-5" aria-labelledby="writes-title">
          <div className="work">
            <h2 id="writes-title" className="sr-only">
              Changes are kept
            </h2>
            <p className="code-label">You send</p>
            <pre className="code" style={{ fontSize: "clamp(0.9375rem, 1.3vw, 1.25rem)" }}>
              <span className="line">PATCH /{SAMPLE_ID}/data/1</span>
              <span className="line changed">{'{ "is_admin": true }'}</span>
            </pre>
            <p className="code-label" style={{ marginBlockStart: "1.5rem" }}>
              Any later <code>GET /{SAMPLE_ID}/data/1</code> returns
            </p>
            <pre className="code" style={{ fontSize: "clamp(0.9375rem, 1.3vw, 1.25rem)" }}>
              <span className="line">{"{"}</span>
              <span className="line">{'  "id": 1,'}</span>
              <span className="line">{'  "full_name": "Maya Patel",'}</span>
              <span className="line">{'  "email": "maya.patel@example.com",'}</span>
              <span className="line">{'  "signed_up": "2026-03-14",'}</span>
              <span className="line changed">{'  "is_admin": true'}</span>
              <span className="line">{"}"}</span>
            </pre>
          </div>
          <p className="context">
            Changes are kept. POST, PUT, PATCH and DELETE change the records,
            and every later call sees the change, the way a real backend would.
          </p>
        </section>

        <section className="piece-6" aria-labelledby="safe-title">
          <h2 className="heading" id="safe-title">
            Safe to call from your deployed site
          </h2>
          <div className="context">
            <p>
              Each Mock API has one API Key and a list of Allowed Domains. A
              call needs both. Use <code>*</code> to allow every website, and
              regenerate the key to end the old one.
            </p>
          </div>
          <div className="work caller">
            <p className="status">
              From <code>myapp.netlify.app</code>, an Allowed Domain:{" "}
              <strong>200</strong>
            </p>
            <pre className="code">
              {'{ "status": "success", "data": [ … ] }'}
            </pre>
          </div>
          <div className="other caller">
            <p className="status">
              From any other website: <strong>403</strong>
            </p>
            <pre className="code" style={{ whiteSpace: "pre-wrap" }}>
              {`{
  "status": "error",
  "message": "This Mock API doesn't accept requests from this domain. Its owner can add it to the Allowed Domains."
}`}
            </pre>
          </div>
        </section>

        <section className="piece-7" id="plans" aria-labelledby="plans-title">
          <div className="work" style={{ overflowX: "auto" }}>
            <table className="plans">
              <caption>
                <h2 id="plans-title">Plans</h2>
                <p>
                  Columns and records count per Mock API. Paid plans aren&apos;t
                  on sale yet, so every account starts on Free.
                </p>
              </caption>
              <thead>
                <tr>
                  <td />
                  {PLANS.map((plan) => (
                    <th key={plan.name} scope="col">
                      {plan.name}
                      <span>{plan.price}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">Mock APIs</th>
                  {PLANS.map((plan) => (
                    <td key={plan.name}>{plan.apis}</td>
                  ))}
                </tr>
                <tr>
                  <th scope="row">Columns</th>
                  {PLANS.map((plan) => (
                    <td key={plan.name}>{plan.columns}</td>
                  ))}
                </tr>
                <tr>
                  <th scope="row">Records</th>
                  {PLANS.map((plan) => (
                    <td key={plan.name}>{plan.records}</td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="piece-8" aria-labelledby="start-title">
          <div className="context">
            <h2 id="start-title">Make this Mock API for real</h2>
            <p>
              Sign up, add these four columns and copy the URL and API Key
              into your app.
            </p>
          </div>
          <ul className="work recap" aria-label="The Columns from the top of the page">
            {PAIR.filter(({ title }) => title).map(
              ({ title, datatype, match }) => (
                <li key={title} className={match ? "match" : undefined}>
                  <span>{title}</span>
                  <span>{datatype}</span>
                </li>
              )
            )}
          </ul>
          <div className="action">
            <Link className="ts-button" href={SIGN_UP}>
              <span>Create a Mock API</span>
            </Link>
            <Link href="/auth">I have an account</Link>
          </div>
        </section>
      </div>

      <footer className="footer">
        <span>
          <span aria-hidden="true">💥 </span>RestPad.io
        </span>
        <span>
          <Link href="/auth">Sign in</Link>
        </span>
      </footer>
    </div>
  );
}
