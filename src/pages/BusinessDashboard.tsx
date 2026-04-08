import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Store, UtensilsCrossed, Pill, Building2, Bus, Truck,
  Bell, MapPin, TrendingUp, CreditCard, Loader2, Wallet, FileText
} from "lucide-react";
import BusinessServiceGrid from "@/components/BusinessServiceGrid";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useLanguageStore } from "@/stores/languageStore";
import { useNavigate } from "react-router-dom";
import { useNotificationStore } from "@/stores/notificationStore";
import BottomNav from "@/components/BottomNav";
import BalanceCard from "@/components/BalanceCard";
import AgencyLocator from "@/components/AgencyLocator";
import AnnouncementBanner from "@/components/AnnouncementBanner";
import jsPDF from "jspdf";
import { toast } from "sonner";

interface Transaction {
  id: string;
  type: string;
  amount: number;
  description: string | null;
  recipient: string | null;
  created_at: string;
  category: string;
}

const enterpriseIcons: Record<string, any> = {
  supermarket: Store, restaurant: UtensilsCrossed, pharmacy: Pill,
  hospital: Building2, transport: Bus, delivery: Truck,
};
const enterpriseLabels: Record<string, { fr: string; en: string }> = {
  supermarket: { fr: "Supermarché", en: "Supermarket" },
  restaurant: { fr: "Restaurant", en: "Restaurant" },
  pharmacy: { fr: "Pharmacie", en: "Pharmacy" },
  hospital: { fr: "Hôpital / Clinique", en: "Hospital / Clinic" },
  transport: { fr: "Transport", en: "Transport" },
  delivery: { fr: "Service de livraison", en: "Delivery Service" },
};

const BusinessDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { language } = useLanguageStore();
  const unreadCount = useNotificationStore((s) => s.unreadCount);

  const [profile, setProfile] = useState<{ full_name: string; business_name: string | null; enterprise_type: string | null } | null>(null);
  const [balance, setBalance] = useState(0);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [showGPS, setShowGPS] = useState(false);
  const [txFilter, setTxFilter] = useState<"all" | "sent" | "received">("all");

  const t = language === "fr" ? {
    sales: "Ventes du jour", orders: "Transactions",
    collect: "Encaisser", send: "Envoyer",
    recent: "Transactions récentes", viewAll: "Voir tout", noTx: "Aucune transaction",
    all: "Tout", sent: "Envoyé", received: "Reçu", export: "Exporter PDF",
  } : {
    sales: "Today's sales", orders: "Transactions",
    collect: "Collect", send: "Send",
    recent: "Recent transactions", viewAll: "View all", noTx: "No transactions",
    all: "All", sent: "Sent", received: "Received", export: "Export PDF",
  };

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const [{ data: p }, { data: w }, { data: tx }] = await Promise.all([
        supabase.from("profiles").select("full_name, business_name, enterprise_type").eq("id", user.id).single(),
        supabase.from("wallets").select("balance").eq("user_id", user.id).single(),
        supabase.from("transactions").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
      ]);
      if (p) setProfile(p);
      if (w) setBalance(w.balance);
      if (tx) setTransactions(tx);
      setLoading(false);
    };
    load();
  }, [user]);

  const today = new Date().toISOString().split("T")[0];
  const todaySales = transactions.filter(tx => tx.created_at.startsWith(today)).reduce((s, tx) => s + Number(tx.amount), 0);
  const filtered = txFilter === "all" ? transactions : transactions.filter(tx => tx.type === txFilter);

  const eType = profile?.enterprise_type || "supermarket";
  const EIcon = enterpriseIcons[eType] || Store;
  const eLabel = enterpriseLabels[eType] || enterpriseLabels.supermarket;
  const displayName = profile?.business_name || profile?.full_name || "Business";

  const exportPDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text(`${displayName} - ${language === "fr" ? "Rapport" : "Report"}`, 14, 22);
    doc.setFontSize(10);
    doc.text(new Date().toLocaleDateString("fr-FR"), 14, 30);
    let y = 42;
    filtered.slice(0, 50).forEach((tx) => {
      doc.text(`${tx.created_at.split("T")[0]} | ${tx.type} | ${Number(tx.amount).toLocaleString("fr-FR")} FCFA | ${tx.description || "-"}`, 14, y);
      y += 7;
      if (y > 280) { doc.addPage(); y = 20; }
    });
    doc.save(`${displayName}_report.pdf`);
    toast.success(language === "fr" ? "PDF exporté" : "PDF exported");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="animate-spin text-primary" size={32} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background max-w-md mx-auto relative pb-28">
      {/* Premium Header */}
      <motion.header
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="gradient-primary px-5 pt-7 pb-5 rounded-b-[1.5rem]"
        style={{ boxShadow: '0 4px 20px -4px hsl(220 80% 50% / 0.25)' }}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-white/[0.12] flex items-center justify-center">
              <EIcon size={16} className="text-primary-foreground/80" />
            </div>
            <div>
              <p className="text-[11px] text-primary-foreground/60 font-medium">
                {language === "fr" ? eLabel.fr : eLabel.en}
              </p>
              <h1 className="text-lg font-heading font-bold text-primary-foreground tracking-tight">{displayName}</h1>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <motion.button whileTap={{ scale: 0.9 }} onClick={() => setShowGPS(true)}
              className="w-8 h-8 rounded-xl bg-white/[0.12] flex items-center justify-center hover:bg-white/[0.2] transition-colors">
              <MapPin size={14} className="text-primary-foreground/70" />
            </motion.button>
            <motion.button whileTap={{ scale: 0.9 }} onClick={() => navigate("/notifications")}
              className="w-8 h-8 rounded-xl bg-white/[0.12] flex items-center justify-center relative hover:bg-white/[0.2] transition-colors">
              <Bell size={14} className="text-primary-foreground/70" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-destructive text-[8px] font-bold text-destructive-foreground flex items-center justify-center">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </motion.button>
          </div>
        </div>
      </motion.header>

      <div className="px-5 space-y-4">
        <BalanceCard />
        <AnnouncementBanner onGPSClick={() => setShowGPS(true)} />

        {/* Sales stats */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="premium-card p-4">
            <p className="text-[11px] text-muted-foreground mb-1">{t.sales}</p>
            <p className="text-xl font-heading font-bold text-foreground">{todaySales.toLocaleString("fr-FR")} <span className="text-sm font-normal text-muted-foreground">F</span></p>
          </div>
          <div className="premium-card p-4">
            <p className="text-[11px] text-muted-foreground mb-1">{t.orders}</p>
            <p className="text-xl font-heading font-bold text-foreground">{transactions.length}</p>
          </div>
        </div>

        {/* Quick actions - Collect & Invoice only (Send/Receive is on BalanceCard) */}
        <div className="grid grid-cols-3 gap-2">
          <motion.button whileTap={{ scale: 0.95 }} onClick={() => navigate("/scanner")}
            className="rounded-xl p-3 text-xs font-medium flex flex-col items-center gap-1.5 gradient-primary text-primary-foreground">
            <Wallet size={16} /> {t.collect}
          </motion.button>
          <motion.button whileTap={{ scale: 0.95 }} onClick={() => navigate("/invoice")}
            className="rounded-xl p-3 text-xs font-medium flex flex-col items-center gap-1.5 bg-muted text-foreground">
            <FileText size={16} /> {language === "fr" ? "Factures" : "Invoices"}
          </motion.button>
          <motion.button whileTap={{ scale: 0.95 }} onClick={exportPDF}
            className="rounded-xl p-3 text-xs font-medium flex flex-col items-center gap-1.5 bg-muted text-foreground">
            <TrendingUp size={16} /> {t.export}
          </motion.button>
        </div>

        {/* Business-specific services (no duplicates) */}
        <BusinessServiceGrid />

        {/* Recent transactions */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-foreground">{t.recent}</h3>
            <button onClick={() => navigate("/history")} className="text-xs text-primary font-medium">{t.viewAll}</button>
          </div>
          <div className="flex gap-2 mb-3">
            {(["all", "sent", "received"] as const).map(f => (
              <button key={f} onClick={() => setTxFilter(f)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${txFilter === f ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
                {t[f]}
              </button>
            ))}
          </div>
          <div className="space-y-2">
            {filtered.length === 0 ? (
              <p className="text-center text-sm text-muted-foreground py-6">{t.noTx}</p>
            ) : filtered.slice(0, 10).map(tx => (
              <div key={tx.id} className="flex items-center justify-between p-3 rounded-xl bg-card border border-border">
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${tx.type === "received" ? "bg-green-500/10" : "bg-destructive/10"}`}>
                    {tx.type === "received" ? <TrendingUp size={14} className="text-green-500" /> : <CreditCard size={14} className="text-destructive" />}
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-foreground">{tx.description || tx.category}</p>
                    <p className="text-[10px] text-muted-foreground">{new Date(tx.created_at).toLocaleDateString("fr-FR")}</p>
                  </div>
                </div>
                <p className={`text-xs font-bold ${tx.type === "received" ? "text-green-500" : "text-destructive"}`}>
                  {tx.type === "received" ? "+" : "-"}{Number(tx.amount).toLocaleString("fr-FR")} F
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <AgencyLocator isOpen={showGPS} onClose={() => setShowGPS(false)} />
      <BottomNav />
    </div>
  );
};

export default BusinessDashboard;
