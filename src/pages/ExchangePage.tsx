import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { ArrowDownUp, ArrowLeft, Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useLanguageStore } from "@/stores/languageStore";
import { toast } from "sonner";

const assets = [
  { symbol: "FCFA", name: "Franc CFA", rate: 1, logo: "🇸🇳" },
  { symbol: "BTC", name: "Bitcoin", rate: 61234520, logo: "₿" },
  { symbol: "ETH", name: "Ethereum", rate: 2145800, logo: "⟠" },
  { symbol: "SOL", name: "Solana", rate: 92350, logo: "◎" },
  { symbol: "BNB", name: "BNB", rate: 365420, logo: "⬡" },
  { symbol: "XRP", name: "XRP", rate: 345, logo: "✕" },
  { symbol: "ADA", name: "Cardano", rate: 285, logo: "🔷" },
  { symbol: "DOGE", name: "Dogecoin", rate: 78, logo: "🐕" },
  { symbol: "TON", name: "Toncoin", rate: 4250, logo: "💎" },
];

const ExchangePage = () => {
  const navigate = useNavigate();
  const { language } = useLanguageStore();
  const [fromAsset, setFromAsset] = useState("FCFA");
  const [toAsset, setToAsset] = useState("BTC");
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(false);

  const text = useMemo(() => language === "fr" ? {
    title: "Échange",
    from: "De",
    to: "Vers",
    amount: "Montant",
    convert: "Convertir",
    result: "Vous recevrez",
    swap: "Inverser",
    rate: "Taux",
    disclaimer: "Les taux sont indicatifs. Le montant final peut varier.",
  } : {
    title: "Exchange",
    from: "From",
    to: "To",
    amount: "Amount",
    convert: "Convert",
    result: "You will receive",
    swap: "Swap",
    rate: "Rate",
    disclaimer: "Rates are indicative. Final amount may vary.",
  }, [language]);

  const fromRate = assets.find(a => a.symbol === fromAsset)?.rate || 1;
  const toRate = assets.find(a => a.symbol === toAsset)?.rate || 1;
  const converted = amount ? ((Number(amount) * fromRate) / toRate) : 0;

  const handleSwap = () => {
    setFromAsset(toAsset);
    setToAsset(fromAsset);
  };

  const handleConvert = async () => {
    if (!amount || Number(amount) <= 0) {
      toast.error(language === "fr" ? "Entrez un montant valide" : "Enter a valid amount");
      return;
    }
    setLoading(true);
    await new Promise(r => setTimeout(r, 1500));
    toast.success(language === "fr" ? `Conversion effectuée : ${converted.toFixed(8)} ${toAsset}` : `Converted: ${converted.toFixed(8)} ${toAsset}`);
    setAmount("");
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-background max-w-md mx-auto pb-8">
      <div className="px-5 pt-6 pb-4">
        <div className="flex items-center gap-3 mb-6">
          <button onClick={() => navigate("/")} className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center">
            <ArrowLeft size={18} className="text-foreground" />
          </button>
          <h1 className="text-lg font-heading font-bold text-foreground">{text.title}</h1>
        </div>

        <div className="space-y-4">
          {/* From */}
          <div className="p-4 rounded-2xl bg-card border border-border">
            <label className="text-xs text-muted-foreground mb-2 block">{text.from}</label>
            <div className="flex items-center gap-3">
              <select
                value={fromAsset}
                onChange={(e) => setFromAsset(e.target.value)}
                className="bg-muted rounded-xl px-3 py-2.5 text-sm font-medium text-foreground outline-none focus:ring-2 focus:ring-primary"
              >
                {assets.map(a => (
                  <option key={a.symbol} value={a.symbol}>{a.logo} {a.symbol}</option>
                ))}
              </select>
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="flex-1 text-right text-xl font-bold text-foreground bg-transparent outline-none placeholder:text-muted-foreground/30"
              />
            </div>
          </div>

          {/* Swap button */}
          <div className="flex justify-center -my-2 relative z-10">
            <motion.button
              whileTap={{ rotate: 180 }}
              onClick={handleSwap}
              className="w-12 h-12 rounded-full gradient-primary flex items-center justify-center shadow-lg"
            >
              <ArrowDownUp size={20} className="text-primary-foreground" />
            </motion.button>
          </div>

          {/* To */}
          <div className="p-4 rounded-2xl bg-card border border-border">
            <label className="text-xs text-muted-foreground mb-2 block">{text.to}</label>
            <div className="flex items-center gap-3">
              <select
                value={toAsset}
                onChange={(e) => setToAsset(e.target.value)}
                className="bg-muted rounded-xl px-3 py-2.5 text-sm font-medium text-foreground outline-none focus:ring-2 focus:ring-primary"
              >
                {assets.map(a => (
                  <option key={a.symbol} value={a.symbol}>{a.logo} {a.symbol}</option>
                ))}
              </select>
              <p className="flex-1 text-right text-xl font-bold text-foreground">
                {converted ? converted.toFixed(toAsset === "FCFA" ? 0 : 8) : "0.00"}
              </p>
            </div>
          </div>

          {/* Rate info */}
          {amount && Number(amount) > 0 && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-3 rounded-xl bg-muted">
              <p className="text-xs text-muted-foreground text-center">
                {text.rate}: 1 {fromAsset} = {(fromRate / toRate).toFixed(toAsset === "FCFA" ? 0 : 8)} {toAsset}
              </p>
            </motion.div>
          )}

          {/* Convert button */}
          <button
            onClick={handleConvert}
            disabled={!amount || Number(amount) <= 0 || loading || fromAsset === toAsset}
            className="w-full py-4 rounded-xl gradient-primary text-primary-foreground font-semibold disabled:opacity-40 flex items-center justify-center gap-2"
          >
            {loading ? <Loader2 size={18} className="animate-spin" /> : <ArrowDownUp size={18} />}
            {text.convert}
          </button>

          <p className="text-[10px] text-muted-foreground text-center">{text.disclaimer}</p>
        </div>
      </div>
    </div>
  );
};

export default ExchangePage;
