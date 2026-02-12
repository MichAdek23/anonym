import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const GIPHY_API_KEY = Deno.env.get("GIPHY_API_KEY");

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    if (!GIPHY_API_KEY) {
      return new Response(
        JSON.stringify({ error: "Giphy API key not configured" }),
        {
          status: 500,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    const url = new URL(req.url);
    const endpoint = url.searchParams.get("endpoint");
    const query = url.searchParams.get("q");
    const limit = url.searchParams.get("limit") || "50";
    const rating = url.searchParams.get("rating") || "g";

    if (!endpoint) {
      return new Response(
        JSON.stringify({ error: "Missing endpoint parameter" }),
        {
          status: 400,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    let giphyUrl = `https://api.giphy.com/v1/${endpoint}?api_key=${GIPHY_API_KEY}&limit=${limit}&rating=${rating}`;

    if (query) {
      giphyUrl += `&q=${encodeURIComponent(query)}`;
    }

    const response = await fetch(giphyUrl);
    const data = await response.json();

    return new Response(JSON.stringify(data), {
      status: response.status,
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json",
      },
    });
  } catch (error) {
    console.error("Error proxying Giphy request:", error);
    return new Response(
      JSON.stringify({ error: "Failed to fetch from Giphy" }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  }
});
