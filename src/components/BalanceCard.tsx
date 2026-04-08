import { motion } from "framer-motion";
import { Eye, EyeOff, Copy, Check, ScanLine, Send, ArrowDownLeft } from "lucide-react";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useLanguageStore } from "@/stores/languageStore";
import windLogo from "@/assets/wind-logo-new.png";

const BalanceCard = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { language } = useLanguageStore();
  const getHideDefault = () => {
    try { const s = localStorage.getItem("wind_security_settings"); return s ? JSON.parse(s).hideBalance === true : false; } catch { return false; }
  };
  const [showBalance, setShowBalance] = useState(!getHideDefault());
  const [copied, setCopied] = useState(false);
  const [balance, setBalance] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  const text = language === "fr" ? {
    balance: "Solde disponible",
    send: "Envoyer",
    receive: "Recevoir",
    copied: "Copié",
  } : {
    balance: "Available balance",
    send: "Send",
    receive: "Receive",
    copied: "Copied",
  };

  useEffect(() => {
    if (!user) return;
    const fetchBalance = () => {
      supabase.from("wallets").select("balance").eq("user_id", user.id).single()
        .then(({ data }) => {
          if (data) setBalance(Number(data.balance));
          setLoading(false);
        });
    };
    fetchBalance();
    const channel = supabase
      .channel('wallet-changes')
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'wallets', filter: `user_id=eq.${user.id}` }, (payload) => {
        setBalance(Number(payload.new.balance));
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user]);

  const copyId = () => {
    if (user) navigator.clipboard.writeText(user.id.slice(0, 8).toUpperCase());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const formattedBalance = new Intl.NumberFormat("fr-FR").format(balance);

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="gradient-primary rounded-[1.25rem] p-5 text-primary-foreground relative overflow-hidden"
      style={{ boxShadow: '0 8px 32px -8px hsl(220 80% 50% / 0.35)' }}
    >
      <div className="absolute top-0 right-0 w-48 h-48 rounded-full bg-white/[0.04] -translate-y-1/2 translate-x-1/3" />
      <div className="absolute bottom-0 left-0 w-32 h-32 rounded-full bg-white/[0.03] translate-y-1/2 -translate-x-1/4" />

      <div className="relative z-10">
        {/* Logo - larger & rounded */}
        <div className="flex justify-center mb-3">
          <div className="w-16 h-16 rounded-2xl bg-white/[0.12] backdrop-blur-sm flex items-center justify-center border border-white/[0.1]">
            <img src={windLogo} alt="WinD" className="w-12 h-12 object-contain rounded-xl" />
          </div>
        </div>

        {/* Balance header */}
        <div className="flex items-center justify-between mb-1">
          <p className="text-[11px] font-medium opacity-65 tracking-widest uppercase">{text.balance}</p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate("/scanner?mode=pay")}
              className="opacity-60 hover:opacity-100 p-1.5 rounded-lg bg-white/10 hover:bg-white/15 transition-all"
              title={language === "fr" ? "Scanner pour payer" : "Scan to pay"}
            >
              <ScanLine size={14} />
            </button>
            <button onClick={copyId} className="text-[10px] opacity-45 hover:opacity-100 flex items-center gap-1 transition-opacity">
              {copied ? <Check size={10} /> : <Copy size={10} />}
              {copied ? text.copied : "ID"}
            </button>
            <button onClick={() => setShowBalance(!showBalance)} className="opacity-50 hover:opacity-100 transition-opacity">
              {showBalance ? <Eye size={14} /> : <EyeOff size={14} />}
            </button>
          </div>
        </div>

        {/* Amount */}
        <motion.h2
          key={showBalance ? "show" : "hide"}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-[2rem] font-heading font-bold mb-4 tracking-tight leading-none"
        >
          {loading ? "..." : showBalance ? `${formattedBalance} F` : "••••••"}
        </motion.h2>

        {/* Send / Receive buttons on the blue card */}
        <div className="flex gap-2.5">
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={() => navigate("/send")}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-white/[0.12] hover:bg-white/[0.2] text-[13px] font-semibold transition-all border border-white/[0.08]"
          >
            <Send size={15} /> {text.send}
          </motion.button>
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={() => navigate("/deposit")}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-white/[0.12] hover:bg-white/[0.2] text-[13px] font-semibold transition-all border border-white/[0.08]"
          >
            <ArrowDownLeft size={15} /> {text.receive}
          </motion.button>
        </div>
      </div>
    </motion.div>
  );
};

export default BalanceCard;
