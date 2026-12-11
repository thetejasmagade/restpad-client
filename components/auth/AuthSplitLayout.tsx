import { AuthQuotes } from "@/components/auth/Quotes";

// Shown when the Quotes table can't be read (Supabase down or paused, env vars
// missing). These pages are prerendered at build time, so a failed fetch must
// not throw or it fails the whole deploy.
const FALLBACK_QUOTE = "Mock your APIs in seconds, ship your frontend sooner.";

async function getQuote(): Promise<string> {
  try {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/Quotes?select=*`,
      {
        headers: {
          apikey: String(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
        },
        method: "GET",
        next: { revalidate: 3600 },
      }
    );
    if (!res.ok) return FALLBACK_QUOTE;

    const quotes: unknown = await res.json();
    if (!Array.isArray(quotes) || quotes.length === 0) return FALLBACK_QUOTE;

    const pick = quotes[Math.floor(Math.random() * quotes.length)];
    return typeof pick?.quote === "string" ? pick.quote : FALLBACK_QUOTE;
  } catch {
    return FALLBACK_QUOTE;
  }
}

export async function AuthSplitLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const quote = await getQuote();

  return (
    <>
      <div className="flex min-h-dvh">
        <main className="mx-auto w-full max-w-lg lg:max-w-none lg:w-[40%]">
          {children}
        </main>
        {/* The quote is decoration, so phones and tablets skip it. */}
        <div className="hidden lg:block lg:w-[60%] min-h-dvh bg-slate-100">
          <AuthQuotes quote={quote} />
        </div>
      </div>
    </>
  );
}
