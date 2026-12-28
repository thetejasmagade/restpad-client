import { SERVICES } from "@/components/base/services";
import Link from "next/link";
import { LandingSampleRequest } from "./LandingSampleRequest";
import { ServiceArt } from "./ServiceArt";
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

/** Cron Jobs are live once the app knows the Cron Jobs service's address,
 * the same switch the app's own menu uses. Until then they're planned. */
const CRON_LIVE = !!process.env.NEXT_PUBLIC_CRON_API_URL;

/** A made-up run history, drawn like the app's job page. */
const SAMPLE_RUNS = [
  { time: "09:30", ok: true, result: "200 in 142 ms", how: "On schedule" },
  { time: "09:22", ok: true, result: "200 in 156 ms", how: "Run by hand" },
  { time: "09:15", ok: false, result: "503 in 2,310 ms", how: "On schedule" },
  { time: "09:00", ok: true, result: "200 in 131 ms", how: "On schedule" },
];

const COLUMNS: [string, string][] = [
  ["full_name", "Full name"],
  ["email", "Email"],
  ["signed_up", "Date"],
  ["is_admin", "Boolean"],
];

const RECORDS = [
  { id: 1, full_name: "Maya Patel", email: "maya.patel@example.com", is_admin: false },
  { id: 2, full_name: "Tomás Herrera", email: "tomas.h@example.net", is_admin: true },
  { id: 3, full_name: "Grace Okafor", email: "grace.okafor@example.org", is_admin: false },
];

const STEPS = [
  {
    title: "Pick your columns",
    text: <>Name each column and choose from 47 datatypes. RestPad fills in sample records.</>,
  },
  {
    title: "Send the API Key",
    text: (
      <>
        Every Mock API gets a URL and a key. Send it in the <code>x-api-key</code> header.
      </>
    ),
  },
  {
    title: "Read and write records",
    text: (
      <>
        GET, POST, PUT, PATCH and DELETE on <code>/{SAMPLE_ID}/data</code>, with paging.
      </>
    ),
  },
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
  { name: "Free", price: "$0", apis: "5", columns: "20", records: "1,000", jobs: "3", every: "15 minutes", note: "Every account starts here." },
  { name: "Starter", price: "$5", apis: "25", columns: "50", records: "10,000", jobs: "25", every: "5 minutes", note: "Not on sale yet." },
  { name: "Premium", price: "$15", apis: "100", columns: "100", records: "100,000", jobs: "100", every: "minute", note: "Not on sale yet." },
];

/** A drawing of the app's Mock API page, not a screenshot. */
function AppPreview({ url }: { url: string }) {
  return (
    <div className="stage">
      <div
        className="app"
        role="img"
        aria-label={`The RestPad app showing a Mock API called Users: its URL, a hidden API Key, four columns and three records returned by GET /${SAMPLE_ID}/data`}
      >
        <div className="app-bar" aria-hidden="true">
          <i />
          <i />
          <i />
          <span>restpad.netlify.app/app/mock-apis</span>
        </div>
        <div className="app-side" aria-hidden="true">
          <b>💥 RestPad.io</b>
          <div>Dashboard</div>
          <div>All services</div>
          <small>Services</small>
          {SERVICES.map(({ id, name, href }) => (
            // The page in the picture.
            <div key={id} className={id === "mock-apis" ? "on" : undefined}>
              {name}
              {!href && <em>Soon</em>}
            </div>
          ))}
          <small>Account</small>
          <div>Billing</div>
          <div>Usage</div>
          <div>Settings</div>
        </div>
        <div className="app-main" aria-hidden="true">
          <h4>Users</h4>
          <div className="app-row">
            <div className="app-url">
              <div className="app-label">URL</div>
              <div className="app-field">{url}</div>
            </div>
            <div className="app-key">
              <div className="app-label">API Key</div>
              <div className="app-field">••••••••••••••••</div>
            </div>
          </div>
          <div>
            <div className="app-label">Columns</div>
            <div className="chips">
              {COLUMNS.map(([key, datatype]) => (
                <span key={key}>
                  {key}
                  <b>{datatype}</b>
                </span>
              ))}
            </div>
          </div>
          <pre className="app-code">
            <span className="m">GET</span> /{SAMPLE_ID}/data{"   "}
            <span className="m">200</span>
            {"\n[\n"}
            {RECORDS.map((record, i) => (
              <span key={record.id}>
                {"  { "}
                {Object.entries(record).map(([key, value], j, all) => (
                  <span key={key}>
                    <span className="k">&quot;{key}&quot;</span>:{" "}
                    {typeof value === "string" ? (
                      <span className="s">&quot;{value}&quot;</span>
                    ) : (
                      String(value)
                    )}
                    {j < all.length - 1 ? ", " : ""}
                  </span>
                ))}
                {i < RECORDS.length - 1 ? " },\n" : " }\n"}
              </span>
            ))}
            {"]"}
          </pre>
        </div>
      </div>
      <span className="call c1" aria-hidden="true">
        <i>1</i>Pick your columns
      </span>
      <span className="call c2" aria-hidden="true">
        <i>2</i>Send the API Key
      </span>
      <span className="call c3" aria-hidden="true">
        <i>3</i>Get JSON records
      </span>
    </div>
  );
}

export function Landing() {
  const origin = serviceOrigin();
  const url = `${origin}/${SAMPLE_ID}/data`;

  return (
    <div className="landing">
      <header className="nav">
        <Link href="/" rel="home" className="brand">
          <span aria-hidden="true">💥 </span>RestPad.io
        </Link>
        <nav aria-label="Main">
          <a href="#services">Services</a>
          <a href="#plans">Plans</a>
          <Link href="/auth">Sign in</Link>
        </nav>
        <Link className="btn nav-action" href={SIGN_UP}>
          Create a Mock API
        </Link>
      </header>

      <main>
        <section className="hero" aria-labelledby="landing-title">
          <p className="tag">
            {CRON_LIVE ? (
              <>
                <b>Live</b> Mock APIs and Cron Jobs · Storage and Load Balancer planned
              </>
            ) : (
              <>
                <b>Live</b> Mock APIs · Storage, Cron and Load Balancer planned
              </>
            )}
          </p>
          <h1 id="landing-title">
            One account for your project&apos;s <span>backend</span>
          </h1>
          <p className="lede">
            {CRON_LIVE
              ? "Pick columns and call a hosted REST API with an API Key, and let Cron Jobs call your URLs on a schedule. Storage and load balancing are on the way."
              : "Start with Mock APIs: pick columns and call a hosted REST API with an API Key. Storage, cron jobs and load balancing are on the way."}
          </p>
          <div className="actions">
            <Link className="btn" href={SIGN_UP}>
              Create a Mock API
            </Link>
            <a className="btn ghost" href="#services">
              See the services
            </a>
          </div>
          <p className="small">
            {CRON_LIVE
              ? "Free plan: 5 Mock APIs with 1,000 records each, and 3 Cron Jobs."
              : "Free plan: 5 Mock APIs, 1,000 records each."}
          </p>
        </section>

        <AppPreview url={url} />

        <section className="steps" aria-labelledby="steps-title">
          <h2 id="steps-title" className="sr-only">
            How a Mock API works
          </h2>
          <ol>
            {STEPS.map(({ title, text }, i) => (
              <li key={title}>
                <i aria-hidden="true">{i + 1}</i>
                <h3>{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="block" id="services" aria-labelledby="services-title">
          <div className="head">
            <h2 id="services-title">Services on one account</h2>
            <p>
              Each service runs under the same account and sign-in.{" "}
              {CRON_LIVE ? "Mock APIs and Cron Jobs work" : "Mock APIs work"} today.
              The others are planned and can&apos;t be used yet.
            </p>
          </div>
          <ul className="services">
            {SERVICES.map(({ id, name, description, href }) => (
              <li key={id} className={href ? "live" : undefined}>
                <ServiceArt id={id} />
                <h3>{name}</h3>
                <p>{description}</p>
                {href ? (
                  <Link className="pill" href={SIGN_UP}>
                    Live now, start free
                  </Link>
                ) : (
                  <span className="pill">Planned</span>
                )}
              </li>
            ))}
          </ul>
        </section>

        <section className="block row wide" aria-labelledby="try-title">
          <div className="copy">
            <h2 id="try-title">Choose from 47 datatypes</h2>
            <p>
              Names, emails, dates, prices, cities and more. Rename a column and
              its key follows. The preview runs in your browser.
            </p>
            <p className="small">
              A real Mock API starts with 20 sample records and can have up to 20
              columns on the Free plan.
            </p>
            <Link className="btn ghost" href={SIGN_UP}>
              Build your own
            </Link>
          </div>
          <div className="panel">
            <TryColumns />
          </div>
        </section>

        <section className="block row flip" aria-labelledby="call-title">
          <div className="copy">
            <h2 id="call-title">Call it from your app</h2>
            <p>
              Copy a ready request in JavaScript, cURL, Python, Java, Go, PHP, Ruby
              or C#. Each answer has <code>status</code> and <code>data</code>, or a{" "}
              <code>message</code> that says what to fix.
            </p>
          </div>
          <div className="panel">
            <LandingSampleRequest url={url} />
          </div>
        </section>

        <section className="block" aria-labelledby="endpoints-title">
          <div className="head">
            <h2 id="endpoints-title">Every Mock API answers these requests</h2>
            <p>
              Send <code>_page</code> and <code>_limit</code> together to get one
              page at a time.
            </p>
          </div>
          <ol className="endpoints">
            {ENDPOINTS.map(([method, path, description]) => (
              <li key={method + path}>
                <span className={`method ${method.toLowerCase()}`}>{method}</span>
                <code>
                  /{SAMPLE_ID}
                  {path}
                </code>
                <span>{description}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className="block row" aria-labelledby="writes-title">
          <div className="copy">
            <h2 id="writes-title">Changes are kept</h2>
            <p>
              POST, PUT, PATCH and DELETE change the records, and every later call
              sees the change, the way a real backend would.
            </p>
          </div>
          <div className="panel codes">
            <p className="code-label">You send</p>
            <pre className="code">
              <span className="line">PATCH /{SAMPLE_ID}/data/1</span>
              <span className="line changed">{'{ "is_admin": true }'}</span>
            </pre>
            <p className="code-label">
              Any later <code>GET /{SAMPLE_ID}/data/1</code> returns
            </p>
            <pre className="code">
              <span className="line">{"{"}</span>
              <span className="line">{'  "id": 1,'}</span>
              <span className="line">{'  "full_name": "Maya Patel",'}</span>
              <span className="line">{'  "email": "maya.patel@example.com",'}</span>
              <span className="line changed">{'  "is_admin": true'}</span>
              <span className="line">{"}"}</span>
            </pre>
          </div>
        </section>

        <section className="block row flip" aria-labelledby="safe-title">
          <div className="copy">
            <h2 id="safe-title">Safe to call from your deployed site</h2>
            <p>
              Each Mock API has one API Key and a list of Allowed Domains. A call
              needs both. Use <code>*</code> to allow every website, and regenerate
              the key to end the old one.
            </p>
          </div>
          <div className="panel codes">
            <p className="code-label">
              From <code>myapp.netlify.app</code>, an Allowed Domain{" "}
              <strong className="ok">200</strong>
            </p>
            <pre className="code">{'{ "status": "success", "data": [ … ] }'}</pre>
            <p className="code-label">
              From any other website <strong className="no">403</strong>
            </p>
            <pre className="code wrap">
              {`{
  "status": "error",
  "message": "This Mock API doesn't accept requests from this domain. Its owner can add it to the Allowed Domains."
}`}
            </pre>
          </div>
        </section>

        {CRON_LIVE && (
          <section className="block row" id="cron-jobs" aria-labelledby="cron-title">
            <div className="copy">
              <h2 id="cron-title">Call your URLs on a schedule</h2>
              <p>
                A Cron Job calls a URL for you, such as every hour or each Monday
                at 9:00 in your time zone. Pick a schedule or write a cron
                expression, and see each answer in the run history.
              </p>
              <p className="small">
                A run succeeds when a 2xx answer comes back within 10 seconds.
                Only public addresses can be called, and redirects aren&apos;t
                followed. Run one by hand any time.
              </p>
              <Link className="btn ghost" href={SIGN_UP}>
                Create a Cron Job
              </Link>
            </div>
            <div className="panel codes">
              <p className="code-label">Example: keep a server awake every 15 minutes</p>
              <pre className="code">
                <span className="line">GET https://api.example.com/health</span>
                <span className="line changed">*/15 * * * *{"  "}Asia/Kolkata</span>
              </pre>
              <p className="code-label">Its run history</p>
              <ol className="runs" aria-label="Example run history">
                {SAMPLE_RUNS.map((run) => (
                  <li key={run.time}>
                    <time>{run.time}</time>
                    <strong className={run.ok ? "ok" : "no"}>{run.ok ? "Succeeded" : "Failed"}</strong>
                    <span>
                      {run.result}
                      <span className="how"> · {run.how}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </section>
        )}

        <section className="block" id="plans" aria-labelledby="plans-title">
          <div className="head">
            <h2 id="plans-title">Plans</h2>
            <p>
              Columns and records count per Mock API. Paid plans aren&apos;t on sale
              yet, so every account starts on Free.
            </p>
          </div>
          <ul className="plans">
            {PLANS.map((plan, i) => (
              <li key={plan.name} className={i === 0 ? "current" : undefined}>
                <h3>{plan.name}</h3>
                <p className="price">
                  {plan.price}
                  <span> a month</span>
                </p>
                <dl>
                  <div>
                    <dt>Mock APIs</dt>
                    <dd>{plan.apis}</dd>
                  </div>
                  <div>
                    <dt>Columns</dt>
                    <dd>{plan.columns}</dd>
                  </div>
                  <div>
                    <dt>Records</dt>
                    <dd>{plan.records}</dd>
                  </div>
                  {CRON_LIVE && (
                    <>
                      <div>
                        <dt>Cron Jobs</dt>
                        <dd>{plan.jobs}</dd>
                      </div>
                      <div>
                        <dt>Runs at most every</dt>
                        <dd>{plan.every}</dd>
                      </div>
                    </>
                  )}
                </dl>
                <p className="small">{plan.note}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="closing" aria-labelledby="start-title">
          <h2 id="start-title">Make your first Mock API</h2>
          <p>Sign up, pick your columns and copy the URL and API Key into your app.</p>
          <div className="actions">
            <Link className="btn light" href={SIGN_UP}>
              Create a Mock API
            </Link>
            <Link className="btn ghost light" href="/auth">
              I have an account
            </Link>
          </div>
        </section>
      </main>

      <footer className="footer">
        <span>
          <span aria-hidden="true">💥 </span>RestPad.io
        </span>
        <Link href="/auth">Sign in</Link>
      </footer>
    </div>
  );
}
