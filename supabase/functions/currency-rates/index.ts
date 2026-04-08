const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const response = await fetch("https://open.er-api.com/v6/latest/XOF");
    if (!response.ok) {
      throw new Error(`Rates API failed: ${response.status}`);
    }

    const payload = await response.json();
    const rates = payload?.rates;

    if (!rates?.USD || !rates?.EUR || !rates?.JPY) {
      throw new Error("Incomplete rates response");
    }

    return new Response(
      JSON.stringify({
        base: "XOF",
        fetched_at: new Date().toISOString(),
        rates: {
          USD: Number(rates.USD),
          EUR: Number(rates.EUR),
          JPY: Number(rates.JPY),
        },
      }),
      {
        status: 200,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      },
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json",
      },
    });
  }
});
