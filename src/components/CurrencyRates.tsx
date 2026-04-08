import { useEffect, useMemo, useState } from "react";
import { RefreshCcw, TrendingDown, TrendingUp } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useLanguageStore } from "@/stores/languageStore";
import { motion } from "framer-motion";

type RatesResponse = {
  base: "XOF";
  fetched_at: string;
  rates: {
    USD: number;
    EUR: number;
    JPY: number;
  };
};

const CurrencyRates = () => {
  const { language } = useLanguageStore();
  const [rates, setRates] = useState<RatesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [prevRates, setPrevRates] = useState<RatesResponse["rates"] | null>(null);

  const text = useMemo(
    () =>
      language === "fr"
        ? { title: "Taux live", subtitle: "MAJ toutes les 30s", retry: "Réessayer" }
        : { title: "Live rates", subtitle: "Updated every 30s", retry: "Retry" },
    [language],
  );

  const fetchRates = async () => {
    setError(null);
    const { data, error } = await supabase.functions.invoke("currency-rates", { method: "GET" });
    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }
    const nextRates = data as RatesResponse;
    setPrevRates(rates?.rates ?? null);
    setRates(nextRates);
    setLoading(false);
  };

  useEffect(() => {
    fetchRates();
    const timer = setInterval(fetchRates, 30000);
    return () => clearInterval(timer);
  }, []);

  const currencies = [
    { code: "USD", flag: "🇺🇸", name: "Dollar" },
    { code: "EUR", flag: "🇪🇺", name: "Euro" },
    { code: "JPY", flag: "🇯🇵", name: "Yen" },
  ] as const;

  return (
    <section className="premium-card p-3.5 space-y-2.5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xs font-heading font-bold text-foreground">{text.title}</h2>
          <p className="text-[10px] text-muted-foreground">{text.subtitle}</p>
        </div>
        <motion.button 
          whileTap={{ scale: 0.9 }}
          onClick={fetchRates} 
          className="w-7 h-7 rounded-lg bg-muted text-muted-foreground flex items-center justify-center hover:bg-accent transition-colors"
        >
          <RefreshCcw size={12} />
        </motion.button>
      </div>

      {loading && <p className="text-[10px] text-muted-foreground animate-pulse">...</p>}

      {error && (
        <button onClick={fetchRates} className="text-[10px] text-destructive font-medium">
          {text.retry}
        </button>
      )}

      {rates && (
        <div className="flex gap-2">
          {currencies.map((currency) => {
            const rate = rates.rates[currency.code];
            const fcfaValue = Math.round(1 / rate);
            const previous = prevRates?.[currency.code] ?? rate;
            const isUp = rate >= previous;
            const TrendIcon = isUp ? TrendingUp : TrendingDown;

            return (
              <motion.div 
                key={currency.code} 
                whileHover={{ y: -1 }}
                className="flex-1 rounded-xl bg-muted/40 p-2.5 border border-border/30 transition-all hover:shadow-sm"
              >
                <div className="flex items-center gap-1.5 mb-1.5">
                  <span className="text-sm">{currency.flag}</span>
                  <span className="text-[10px] font-semibold text-foreground">{currency.code}</span>
                  <TrendIcon size={10} className={isUp ? "text-success ml-auto" : "text-destructive ml-auto"} />
                </div>
                <p className="text-xs font-heading font-bold text-foreground">{fcfaValue.toLocaleString()} <span className="text-muted-foreground font-normal text-[10px]">FCFA</span></p>
              </motion.div>
            );
          })}
        </div>
      )}
    </section>
  );
};

export default CurrencyRates;
