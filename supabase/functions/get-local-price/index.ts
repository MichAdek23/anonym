import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Authorization, X-Client-Info, Apikey",
};

const PRICE_NGN = 5000;

function formatCurrency(amount: number, currency: string): string {
  if (currency === "NGN") {
    return `\u20A6${amount.toLocaleString("en")}`;
  }
  try {
    return new Intl.NumberFormat("en", {
      style: "currency",
      currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString("en")}`;
  }
}

function ngnResponse(): Response {
  return new Response(
    JSON.stringify({
      amount: PRICE_NGN,
      currency: "NGN",
      formatted: formatCurrency(PRICE_NGN, "NGN"),
      isLocal: true,
    }),
    {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    }
  );
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "";

    if (!ip) return ngnResponse();

    const geoRes = await fetch(`https://ipwho.is/${ip}`);
    if (!geoRes.ok) return ngnResponse();

    const geo = await geoRes.json();
    if (!geo.success) return ngnResponse();

    const currencyCode = geo.currency?.code;
    if (!currencyCode || currencyCode === "NGN") return ngnResponse();

    const rateRes = await fetch("https://open.er-api.com/v6/latest/NGN");
    if (!rateRes.ok) return ngnResponse();

    const rateData = await rateRes.json();
    const rate = rateData.rates?.[currencyCode];
    if (!rate) return ngnResponse();

    const converted = Math.ceil(PRICE_NGN * rate);

    return new Response(
      JSON.stringify({
        amount: converted,
        currency: currencyCode,
        formatted: formatCurrency(converted, currencyCode),
        isLocal: false,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch {
    return ngnResponse();
  }
});
