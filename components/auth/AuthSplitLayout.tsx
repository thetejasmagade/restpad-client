import { AuthQuotes } from "@/components/auth/Quotes";

async function getQuote(): Promise<any> {
  let quote = await fetch(
    `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/Quotes?select=*`,
    {
      headers: {
        apikey: String(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
      },
      method: "GET",
      cache: "force-cache",
    }
  );

  quote = await quote.json();
  
  return quote;
}

export async function AuthSplitLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  let data: any = await getQuote();
  data = data[Math.floor(Math.random() * data.length)];

  return (
    <>
      <div className="flex items-center justify-between min-h-screen">
        <div className="w-[40%] h-screen">
          {children}
        </div>
        <div className="w-[70%] h-screen bg-slate-100">
          <AuthQuotes quote={data.quote} />
        </div>
      </div>
    </>
  );
}
