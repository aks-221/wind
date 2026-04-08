const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const ids = "bitcoin,ethereum,binancecoin,solana,ripple,cardano,dogecoin,the-open-network";
    const url = `https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd&include_24hr_change=true`;

    const response = await fetch(url, {
      headers: { Accept: "application/json" },
    });

    if (!response.ok) {
      throw new Error(`CoinGecko API failed: ${response.status}`);
    }

    const data = await response.json();

    // XOF rate (approximate: 1 USD ≈ 610 XOF)
    const USD_TO_XOF = 610;

    const cryptos = [
      { id: "bitcoin", symbol: "BTC", name: "Bitcoin", logo: "https://cdn.jsdelivr.net/gh/atomiclabs/cryptocurrency-icons@1a63530be6e374711a8554f31b17e4cb92c25fa5/128/color/btc.png", prefix: "bc1q" },
      { id: "ethereum", symbol: "ETH", name: "Ethereum", logo: "https://cdn.jsdelivr.net/gh/atomiclabs/cryptocurrency-icons@1a63530be6e374711a8554f31b17e4cb92c25fa5/128/color/eth.png", prefix: "0x" },
      { id: "binancecoin", symbol: "BNB", name: "BNB", logo: "https://cdn.jsdelivr.net/gh/atomiclabs/cryptocurrency-icons@1a63530be6e374711a8554f31b17e4cb92c25fa5/128/color/bnb.png", prefix: "bnb1" },
      { id: "solana", symbol: "SOL", name: "Solana", logo: "https://cdn.jsdelivr.net/gh/atomiclabs/cryptocurrency-icons@1a63530be6e374711a8554f31b17e4cb92c25fa5/128/color/sol.png", prefix: "So1" },
      { id: "ripple", symbol: "XRP", name: "XRP", logo: "https://cdn.jsdelivr.net/gh/atomiclabs/cryptocurrency-icons@1a63530be6e374711a8554f31b17e4cb92c25fa5/128/color/xrp.png", prefix: "r" },
      { id: "cardano", symbol: "ADA", name: "Cardano", logo: "https://cdn.jsdelivr.net/gh/atomiclabs/cryptocurrency-icons@1a63530be6e374711a8554f31b17e4cb92c25fa5/128/color/ada.png", prefix: "addr1" },
      { id: "dogecoin", symbol: "DOGE", name: "Dogecoin", logo: "https://cdn.jsdelivr.net/gh/atomiclabs/cryptocurrency-icons@1a63530be6e374711a8554f31b17e4cb92c25fa5/128/color/doge.png", prefix: "D" },
      { id: "the-open-network", symbol: "TON", name: "Toncoin", logo: "https://ton.org/download/ton_symbol.png", prefix: "EQ" },
    ];

    const result = cryptos.map((c) => {
      const coinData = data[c.id];
      const priceUsd = coinData?.usd ?? 0;
      const change24h = coinData?.usd_24h_change ?? 0;
      const priceFcfa = Math.round(priceUsd * USD_TO_XOF);

      return {
        ...c,
        price_usd: priceUsd,
        price_fcfa: priceFcfa,
        change_24h: Math.round(change24h * 100) / 100,
        positive: change24h >= 0,
      };
    });

    return new Response(JSON.stringify({ cryptos: result, fetched_at: new Date().toISOString() }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("crypto-rates error:", message);
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
