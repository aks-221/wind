import { useEffect, useMemo, useState, useCallback } from "react";
import { motion } from "framer-motion";
import {
  UserCog, ArrowUpRight, ArrowDownLeft, Users, Wallet, Bell, Download, Search,
  TrendingUp, TrendingDown, FileText, ChevronRight, Loader2, CreditCard, Phone,
  Building2, Gift, Lock, Bus, BarChart3, RefreshCcw, ScanLine, History, Filter,
  Receipt, Zap, Globe, MapPin
} from "lucide-react";
import ServiceGrid from "@/components/ServiceGrid";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from "recharts";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useLanguageStore } from "@/stores/languageStore";
import { useNavigate } from "react-router-dom";
import { useNotificationStore } from "@/stores/notificationStore";
import BottomNav from "@/components/BottomNav";
import AgencyLocator from "@/components/AgencyLocator";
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

type TabType = "overview" | "services" | "clients" | "commissions" | "transactions" | "reports";

const AgentDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { language } = useLanguageStore();
  const unreadCount = useNotificationStore((s) => s.unreadCount);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [balance, setBalance] = useState(0);
  const [profile, setProfile] = useState<{ full_name: string } | null>(null);
  const [activeTab, setActiveTab] = useState<TabType>("overview");
  const [searchQuery, setSearchQuery] = useState("");
  const [txFilter, setTxFilter] = useState<"all" | "sent" | "received" | "bills" | "airtime">("all");
  const [periodFilter, setPeriodFilter] = useState<"week" | "month" | "year">("month");
  const [fxRates, setFxRates] = useState<{ eur: number; usd: number } | null>(null);
  const [scanMode, setScanMode] = useState<"collect" | "send" | null>(null);
  const [scanAmount, setScanAmount] = useState("");
  const [showGPS, setShowGPS] = useState(false);

  const hour = new Date().getHours();
  const greeting = hour >= 18 || hour < 5
    ? (language === "fr" ? "Bonsoir" : "Good evening")
    : (language === "fr" ? "Bonjour" : "Hello");

  const t = useMemo(() => language === "fr" ? {
    dashboard: "Dashboard Agent",
    overview: "Aperçu",
    services: "Services",
    clients: "Clients",
    commissions: "Commissions",
    transactions: "Transactions",
    reports: "Rapports",
    totalBalance: "Solde total",
    sent: "Envois",
    received: "Reçus",
    bills: "Factures",
    airtime: "Airtime",
    clientsServed: "Clients servis",
    commission: "Commission (2%)",
    recentTx: "Transactions récentes",
    noTx: "Aucune transaction",
    searchClients: "Rechercher un client...",
    exportPDF: "Exporter PDF",
    dailyCommission: "Commission journalière",
    weeklyCommission: "Commission hebdomadaire",
    monthlyCommission: "Commission mensuelle",
    totalCommission: "Commission totale",
    generateReport: "Générer un rapport",
    collect: "Encaisser",
    send: "Envoyer",
    viewAll: "Voir tout",
    clientName: "Client",
    amount: "Montant",
    date: "Date",
    type: "Type",
    topClients: "Meilleurs clients",
    todayActivity: "Activité du jour",
    weekActivity: "Cette semaine",
    all: "Tout",
    week: "Semaine",
    month: "Mois",
    year: "Année",
    statistics: "Statistiques",
    liveRates: "Taux live",
    payments: "Paiements",
    bank: "Banque",
    rewards: "Récompenses",
    vault: "Coffre",
    transport: "Transport",
    crypto: "Crypto",
    exchange: "Échange",
    history: "Historique",
    export: "Exporter",
    scanToCollect: "Scanner pour encaisser",
    scanToSend: "Scanner pour envoyer",
    validateAmount: "Valider le montant",
    enterAmount: "Entrez le montant",
    cancel: "Annuler",
    confirm: "Confirmer",
    scanQR: "Scanner QR",
    ticker: "Bande annonce",
    totalVolume: "Volume total",
    avgTransaction: "Moy. transaction",
    fcfa: "FCFA",
  } : {
    dashboard: "Agent Dashboard",
    overview: "Overview",
    services: "Services",
    clients: "Clients",
    commissions: "Commissions",
    transactions: "Transactions",
    reports: "Reports",
    totalBalance: "Total balance",
    sent: "Sent",
    received: "Received",
    bills: "Bills",
    airtime: "Airtime",
    clientsServed: "Clients served",
    commission: "Commission (2%)",
    recentTx: "Recent transactions",
    noTx: "No transactions",
    searchClients: "Search client...",
    exportPDF: "Export PDF",
    dailyCommission: "Daily commission",
    weeklyCommission: "Weekly commission",
    monthlyCommission: "Monthly commission",
    totalCommission: "Total commission",
    generateReport: "Generate report",
    collect: "Collect",
    send: "Send",
    viewAll: "View all",
    clientName: "Client",
    amount: "Amount",
    date: "Date",
    type: "Type",
    topClients: "Top clients",
    todayActivity: "Today's activity",
    weekActivity: "This week",
    all: "All",
    week: "Week",
    month: "Month",
    year: "Year",
    statistics: "Statistics",
    liveRates: "Live rates",
    payments: "Payments",
    bank: "Bank",
    rewards: "Rewards",
    vault: "Vault",
    transport: "Transport",
    crypto: "Crypto",
    exchange: "Exchange",
    history: "History",
    export: "Export",
    scanToCollect: "Scan to collect",
    scanToSend: "Scan to send",
    validateAmount: "Validate amount",
    enterAmount: "Enter amount",
    cancel: "Cancel",
    confirm: "Confirm",
    scanQR: "Scan QR",
    ticker: "News ticker",
    totalVolume: "Total volume",
    avgTransaction: "Avg. transaction",
    fcfa: "FCFA",
  }, [language]);

  // Fetch FX rates
  const fetchFx = useCallback(async () => {
    const { data } = await supabase.functions.invoke("currency-rates", { method: "GET" });
    if (data?.rates) {
      const eurRate = data.rates.EUR;
      const usdRate = data.rates.USD;
      setFxRates({ eur: eurRate ? Math.round(1 / eurRate) : 655, usd: usdRate ? Math.round(1 / usdRate) : 610 });
    }
  }, []);

  useEffect(() => {
    fetchFx();
    const timer = setInterval(fetchFx, 30000);
    return () => clearInterval(timer);
  }, [fetchFx]);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const [{ data: tx }, { data: wallet }, { data: prof }] = await Promise.all([
        supabase.from("transactions").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
        supabase.from("wallets").select("balance").eq("user_id", user.id).single(),
        supabase.from("profiles").select("full_name").eq("id", user.id).single(),
      ]);
      setTransactions(tx ?? []);
      setBalance(Number(wallet?.balance ?? 0));
      setProfile(prof);
      setLoading(false);
    };
    load();

    const channel = supabase
      .channel("agent-wallet")
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "wallets", filter: `user_id=eq.${user.id}` }, (payload) => {
        setBalance(Number(payload.new.balance));
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [user]);

  const stats = useMemo(() => {
    const sent = transactions.filter(tx => tx.type === "sent").reduce((s, tx) => s + Number(tx.amount), 0);
    const received = transactions.filter(tx => tx.type === "received").reduce((s, tx) => s + Number(tx.amount), 0);
    const totalVolume = sent + received;
    const commission = Math.round(totalVolume * 0.02);

    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekStart = new Date(todayStart.getTime() - todayStart.getDay() * 86400000);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const todayTx = transactions.filter(tx => new Date(tx.created_at) >= todayStart);
    const weekTx = transactions.filter(tx => new Date(tx.created_at) >= weekStart);
    const monthTx = transactions.filter(tx => new Date(tx.created_at) >= monthStart);

    const dailyComm = Math.round(todayTx.reduce((s, tx) => s + Number(tx.amount), 0) * 0.02);
    const weeklyComm = Math.round(weekTx.reduce((s, tx) => s + Number(tx.amount), 0) * 0.02);
    const monthlyComm = Math.round(monthTx.reduce((s, tx) => s + Number(tx.amount), 0) * 0.02);

    const uniqueClients = new Set(transactions.map(tx => tx.recipient).filter(Boolean)).size;
    const avgTx = transactions.length > 0 ? Math.round(totalVolume / transactions.length) : 0;

    return { sent, received, totalVolume, commission, dailyComm, weeklyComm, monthlyComm, uniqueClients, todayTxCount: todayTx.length, weekTxCount: weekTx.length, avgTx };
  }, [transactions]);

  const filteredTransactions = useMemo(() => {
    let filtered = [...transactions];
    const now = new Date();

    // Period filter
    if (periodFilter === "week") {
      const weekStart = new Date(now.getTime() - 7 * 86400000);
      filtered = filtered.filter(tx => new Date(tx.created_at) >= weekStart);
    } else if (periodFilter === "month") {
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
      filtered = filtered.filter(tx => new Date(tx.created_at) >= monthStart);
    } else if (periodFilter === "year") {
      const yearStart = new Date(now.getFullYear(), 0, 1);
      filtered = filtered.filter(tx => new Date(tx.created_at) >= yearStart);
    }

    // Type filter
    if (txFilter === "sent") filtered = filtered.filter(tx => tx.type === "sent");
    else if (txFilter === "received") filtered = filtered.filter(tx => tx.type === "received");
    else if (txFilter === "bills") filtered = filtered.filter(tx => tx.category === "bill" || tx.category === "utility");
    else if (txFilter === "airtime") filtered = filtered.filter(tx => tx.category === "airtime");

    return filtered;
  }, [transactions, txFilter, periodFilter]);

  const topClients = useMemo(() => {
    const clientMap: Record<string, { name: string; total: number; count: number }> = {};
    transactions.forEach(tx => {
      const key = tx.recipient || tx.description || "Unknown";
      if (!clientMap[key]) clientMap[key] = { name: key, total: 0, count: 0 };
      clientMap[key].total += Number(tx.amount);
      clientMap[key].count += 1;
    });
    return Object.values(clientMap).sort((a, b) => b.total - a.total).slice(0, 10);
  }, [transactions]);

  const filteredClients = useMemo(() => {
    if (!searchQuery.trim()) return topClients;
    const q = searchQuery.toLowerCase();
    return topClients.filter(c => c.name.toLowerCase().includes(q));
  }, [topClients, searchQuery]);

  const handleExportPDF = () => {
    const doc = new jsPDF();
    const displayName = profile?.full_name || "Agent WinD";

    doc.setFontSize(18);
    doc.text("WinD - " + (language === "fr" ? "Rapport Agent" : "Agent Report"), 20, 20);
    doc.setFontSize(11);
    doc.text(`Agent : ${displayName}`, 20, 32);
    doc.text(`Date : ${new Date().toLocaleDateString(language === "fr" ? "fr-FR" : "en-US")}`, 20, 40);

    doc.setFontSize(13);
    doc.text(language === "fr" ? "Résumé" : "Summary", 20, 55);
    doc.setFontSize(10);
    doc.text(`${t.totalBalance} : ${balance.toLocaleString("fr-FR")} FCFA`, 20, 65);
    doc.text(`${t.sent} : ${stats.sent.toLocaleString("fr-FR")} FCFA`, 20, 73);
    doc.text(`${t.received} : ${stats.received.toLocaleString("fr-FR")} FCFA`, 20, 81);
    doc.text(`${t.totalCommission} (2%) : ${stats.commission.toLocaleString("fr-FR")} FCFA`, 20, 89);
    doc.text(`${t.clientsServed} : ${stats.uniqueClients}`, 20, 97);

    doc.setFontSize(13);
    doc.text(t.recentTx, 20, 115);
    doc.setFontSize(9);

    const recentTx = filteredTransactions.slice(0, 20);
    recentTx.forEach((tx, i) => {
      const y = 125 + i * 8;
      if (y > 275) return;
      const date = new Date(tx.created_at).toLocaleDateString(language === "fr" ? "fr-FR" : "en-US");
      const sign = tx.type === "received" ? "+" : "-";
      doc.text(`${date} | ${sign}${Number(tx.amount).toLocaleString("fr-FR")} FCFA | ${tx.description || tx.category}`, 20, y);
    });

    doc.save(`wind-agent-${language === "fr" ? "rapport" : "report"}-${new Date().toISOString().slice(0, 10)}.pdf`);
    toast.success(language === "fr" ? "Rapport exporté" : "Report exported");
  };

  const handleScanAction = (mode: "collect" | "send") => {
    setScanMode(mode);
    setScanAmount("");
  };

  const handleConfirmScan = () => {
    const amount = parseFloat(scanAmount);
    if (!amount || amount <= 0) {
      toast.error(language === "fr" ? "Montant invalide" : "Invalid amount");
      return;
    }
    toast.success(
      scanMode === "collect"
        ? (language === "fr" ? `Encaissement de ${amount.toLocaleString("fr-FR")} FCFA confirmé` : `Collection of ${amount.toLocaleString("fr-FR")} FCFA confirmed`)
        : (language === "fr" ? `Envoi de ${amount.toLocaleString("fr-FR")} FCFA confirmé` : `Send of ${amount.toLocaleString("fr-FR")} FCFA confirmed`)
    );
    setScanMode(null);
    setScanAmount("");
  };

  const displayName = profile?.full_name || user?.user_metadata?.full_name || "Agent";

  // Service items are now imported from ServiceGrid for consistency

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 size={24} className="animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background max-w-md mx-auto pb-24">
      {/* Premium Header Band */}
      <div className="gradient-primary px-5 pt-6 pb-5 rounded-b-[1.5rem]" style={{ boxShadow: '0 4px 20px -4px hsl(220 80% 50% / 0.25)' }}>
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-[11px] text-primary-foreground/60">{greeting} 👋</p>
            <h1 className="text-base font-heading font-bold text-primary-foreground">{displayName}</h1>
          </div>
          <div className="flex items-center gap-1">
            <button onClick={() => setShowGPS(true)} className="w-8 h-8 rounded-xl bg-white/[0.12] flex items-center justify-center hover:bg-white/[0.2] transition-colors">
              <MapPin size={14} className="text-primary-foreground/70" />
            </button>
            <button onClick={() => navigate("/notifications")} className="w-8 h-8 rounded-xl bg-white/[0.12] flex items-center justify-center relative hover:bg-white/[0.2] transition-colors">
              <Bell size={14} className="text-primary-foreground/70" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[14px] h-[14px] px-0.5 rounded-full bg-destructive text-destructive-foreground text-[8px] font-bold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      <div className="px-5 pt-4 space-y-4">
        {/* Balance Card */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }} className="gradient-primary rounded-[1.25rem] p-5 text-primary-foreground relative overflow-hidden" style={{ boxShadow: '0 8px 32px -8px hsl(220 80% 50% / 0.35)' }}>
          <div className="absolute top-0 right-0 w-36 h-36 rounded-full bg-white/[0.04] -translate-y-1/2 translate-x-1/3" />
          <div className="relative z-10">
            <div className="flex justify-center mb-2">
              <div className="w-14 h-14 rounded-2xl bg-white/[0.12] backdrop-blur-sm flex items-center justify-center border border-white/[0.1]">
                <img src="/wind-logo-new.png" alt="WinD" className="w-10 h-10 object-contain rounded-xl" />
              </div>
            </div>
            <p className="text-[11px] opacity-65 tracking-widest uppercase">{t.totalBalance}</p>
            <h2 className="text-[2rem] font-heading font-bold mb-1 leading-none">{balance.toLocaleString("fr-FR")} F</h2>
            {fxRates && (
              <div className="flex gap-3 text-[10px] opacity-55 mb-4">
                <span>1 EUR = {fxRates.eur.toLocaleString("fr-FR")} F</span>
                <span>1 USD = {fxRates.usd.toLocaleString("fr-FR")} F</span>
              </div>
            )}
            <div className="flex gap-2.5">
              <motion.button whileTap={{ scale: 0.95 }} onClick={() => handleScanAction("collect")} className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-white/[0.12] hover:bg-white/[0.2] text-[13px] font-semibold transition-all border border-white/[0.08]">
                <ScanLine size={15} /> {t.collect}
              </motion.button>
              <motion.button whileTap={{ scale: 0.95 }} onClick={() => handleScanAction("send")} className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-white/[0.12] hover:bg-white/[0.2] text-[13px] font-semibold transition-all border border-white/[0.08]">
                <ArrowUpRight size={15} /> {t.send}
              </motion.button>
            </div>
          </div>
        </motion.div>

        {/* News Ticker */}
        <div className="rounded-xl bg-muted/50 border border-border overflow-hidden">
          <div className="flex items-center gap-2 px-3 py-2">
            <Globe size={12} className="text-primary shrink-0" />
            <div className="overflow-hidden flex-1">
              <motion.p
                animate={{ x: [0, -600] }}
                transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
                className="text-[10px] text-muted-foreground whitespace-nowrap"
              >
                {language === "fr"
                  ? "🔥 WinD Agent — Gérez vos clients et commissions en temps réel • Taux EUR/USD mis à jour toutes les 30s • Nouveau : Export PDF amélioré • Crypto et Bourse disponibles"
                  : "🔥 WinD Agent — Manage clients and commissions in real time • EUR/USD rates updated every 30s • New: Enhanced PDF export • Crypto and Stock available"}
              </motion.p>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex bg-muted rounded-xl p-1 gap-0.5 overflow-x-auto">
          {(["overview", "services", "clients", "commissions", "transactions", "reports"] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`shrink-0 px-3 py-2 rounded-lg text-[10px] font-medium transition-all ${activeTab === tab ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"}`}
            >
              {t[tab]}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      <div className="px-5 space-y-4">
        {/* OVERVIEW */}
        {activeTab === "overview" && (
          <>
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: t.sent, value: `${stats.sent.toLocaleString("fr-FR")} F`, icon: ArrowUpRight, color: "bg-destructive/10 text-destructive" },
                { label: t.received, value: `${stats.received.toLocaleString("fr-FR")} F`, icon: ArrowDownLeft, color: "bg-success/10 text-success" },
                { label: t.clientsServed, value: stats.uniqueClients.toString(), icon: Users, color: "bg-accent text-accent-foreground" },
                { label: t.commission, value: `${stats.commission.toLocaleString("fr-FR")} F`, icon: TrendingUp, color: "bg-primary/10 text-primary" },
              ].map(card => (
                <div key={card.label} className="rounded-xl border border-border bg-card p-3">
                  <div className={`w-9 h-9 rounded-lg ${card.color} flex items-center justify-center mb-2`}>
                    <card.icon size={16} />
                  </div>
                  <p className="text-[10px] text-muted-foreground">{card.label}</p>
                  <p className="text-sm font-heading font-bold text-foreground">{card.value}</p>
                </div>
              ))}
            </div>

            {/* Stats row */}
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-xl border border-border bg-card p-3 text-center">
                <p className="text-[10px] text-muted-foreground">{t.totalVolume}</p>
                <p className="text-xs font-bold text-foreground">{stats.totalVolume.toLocaleString("fr-FR")} F</p>
              </div>
              <div className="rounded-xl border border-border bg-card p-3 text-center">
                <p className="text-[10px] text-muted-foreground">{t.avgTransaction}</p>
                <p className="text-xs font-bold text-foreground">{stats.avgTx.toLocaleString("fr-FR")} F</p>
              </div>
              <div className="rounded-xl border border-border bg-card p-3 text-center">
                <p className="text-[10px] text-muted-foreground">{t.todayActivity}</p>
                <p className="text-xs font-bold text-primary">{stats.todayTxCount} tx</p>
              </div>
            </div>

            {/* Recent transactions */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-semibold text-foreground">{t.recentTx}</h3>
                <button onClick={() => setActiveTab("transactions")} className="text-[10px] text-primary font-medium flex items-center gap-1">
                  {t.viewAll} <ChevronRight size={12} />
                </button>
              </div>
              <div className="space-y-2">
                {transactions.slice(0, 5).map(tx => (
                  <div key={tx.id} className="flex items-center gap-3 p-3 rounded-xl bg-card border border-border">
                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${tx.type === "received" ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive"}`}>
                      {tx.type === "received" ? <ArrowDownLeft size={16} /> : <ArrowUpRight size={16} />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-foreground truncate">{tx.description || tx.category}</p>
                      <p className="text-[10px] text-muted-foreground">{new Date(tx.created_at).toLocaleDateString(language === "fr" ? "fr-FR" : "en-US")}</p>
                    </div>
                    <p className={`text-xs font-bold ${tx.type === "received" ? "text-success" : "text-foreground"}`}>
                      {tx.type === "received" ? "+" : "-"}{Number(tx.amount).toLocaleString("fr-FR")} F
                    </p>
                  </div>
                ))}
                {transactions.length === 0 && <p className="text-xs text-muted-foreground text-center py-4">{t.noTx}</p>}
              </div>
            </div>
          </>
        )}

        {/* SERVICES */}
        {activeTab === "services" && (
          <div className="space-y-4">
            <ServiceGrid />

            {/* Quick actions */}
            <div className="grid grid-cols-2 gap-3">
              <button onClick={() => navigate("/history")} className="flex items-center gap-2 p-3 rounded-xl bg-card border border-border">
                <History size={16} className="text-primary" />
                <span className="text-xs font-medium text-foreground">{t.history}</span>
              </button>
              <button onClick={handleExportPDF} className="flex items-center gap-2 p-3 rounded-xl bg-card border border-border">
                <Download size={16} className="text-primary" />
                <span className="text-xs font-medium text-foreground">{t.export}</span>
              </button>
            </div>

            {/* Live rates card */}
            {fxRates && (
              <div className="rounded-xl border border-border bg-card p-4">
                <div className="flex items-center gap-2 mb-2">
                  <RefreshCcw size={14} className="text-primary" />
                  <h3 className="text-xs font-semibold text-foreground">{t.liveRates}</h3>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-lg bg-muted">
                    <p className="text-[10px] text-muted-foreground">EUR → FCFA</p>
                    <p className="text-sm font-bold text-foreground">{fxRates.eur.toLocaleString("fr-FR")} F</p>
                  </div>
                  <div className="p-3 rounded-lg bg-muted">
                    <p className="text-[10px] text-muted-foreground">USD → FCFA</p>
                    <p className="text-sm font-bold text-foreground">{fxRates.usd.toLocaleString("fr-FR")} F</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* CLIENTS */}
        {activeTab === "clients" && (
          <div className="space-y-3">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder={t.searchClients}
                className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-muted text-sm text-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
            <h3 className="text-xs font-semibold text-foreground">{t.topClients}</h3>
            {filteredClients.map((client, i) => (
              <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-card border border-border">
                <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center">
                  <Users size={16} className="text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-foreground truncate">{client.name}</p>
                  <p className="text-[10px] text-muted-foreground">{client.count} transactions</p>
                </div>
                <p className="text-xs font-bold text-foreground">{client.total.toLocaleString("fr-FR")} F</p>
              </div>
            ))}
            {filteredClients.length === 0 && <p className="text-xs text-muted-foreground text-center py-4">{t.noTx}</p>}
          </div>
        )}

        {/* COMMISSIONS */}
        {activeTab === "commissions" && (() => {
          // Build chart data from transactions
          const chartData = (() => {
            const days = language === "fr"
              ? ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"]
              : ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
            const now = new Date();
            const weekStart = new Date(now);
            weekStart.setDate(now.getDate() - now.getDay() + 1);

            return days.map((name, i) => {
              const dayDate = new Date(weekStart);
              dayDate.setDate(weekStart.getDate() + i);
              const dayStr = dayDate.toDateString();
              const dayTx = transactions.filter(tx => new Date(tx.created_at).toDateString() === dayStr);
              const vol = dayTx.reduce((s, tx) => s + Number(tx.amount), 0);
              return { name, volume: vol, commission: Math.round(vol * 0.02) };
            });
          })();

          return (
          <div className="space-y-4">
            {/* Commission cards */}
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: t.dailyCommission, value: stats.dailyComm, icon: Zap },
                { label: t.weeklyCommission, value: stats.weeklyComm, icon: TrendingUp },
                { label: t.monthlyCommission, value: stats.monthlyComm, icon: BarChart3 },
                { label: t.totalCommission, value: stats.commission, icon: TrendingUp },
              ].map(item => (
                <div key={item.label} className="rounded-xl border border-border bg-card p-3">
                  <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center mb-2">
                    <item.icon size={16} />
                  </div>
                  <p className="text-[10px] text-muted-foreground">{item.label}</p>
                  <p className="text-sm font-heading font-bold text-foreground">{item.value.toLocaleString("fr-FR")} F</p>
                </div>
              ))}
            </div>

            {/* Commission Bar Chart */}
            <div className="rounded-xl border border-border bg-card p-4">
              <h4 className="text-xs font-semibold text-foreground mb-3 flex items-center gap-2">
                <BarChart3 size={14} className="text-primary" />
                {language === "fr" ? "Commissions cette semaine" : "This week's commissions"}
              </h4>
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} />
                  <YAxis tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} />
                  <Tooltip
                    contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "0.75rem", fontSize: 12 }}
                    formatter={(value: number) => [`${value.toLocaleString("fr-FR")} F`, language === "fr" ? "Commission" : "Commission"]}
                  />
                  <Bar dataKey="commission" fill="hsl(211 80% 50%)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Volume Area Chart */}
            <div className="rounded-xl border border-border bg-card p-4">
              <h4 className="text-xs font-semibold text-foreground mb-3 flex items-center gap-2">
                <TrendingUp size={14} className="text-success" />
                {language === "fr" ? "Volume de transactions" : "Transaction volume"}
              </h4>
              <ResponsiveContainer width="100%" height={160}>
                <AreaChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} />
                  <YAxis tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} />
                  <Tooltip
                    contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "0.75rem", fontSize: 12 }}
                    formatter={(value: number) => [`${value.toLocaleString("fr-FR")} F`, "Volume"]}
                  />
                  <Area type="monotone" dataKey="volume" stroke="hsl(152 60% 45%)" fill="hsl(152 60% 45% / 0.15)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div className="p-3 rounded-xl bg-accent/30 border border-border">
              <p className="text-[10px] text-muted-foreground">
                {language === "fr"
                  ? "Les commissions sont calculées à 2% du volume total des transactions effectuées."
                  : "Commissions are calculated at 2% of total transaction volume."}
              </p>
            </div>
          </div>
          );
        })()}

        {/* TRANSACTIONS */}
        {activeTab === "transactions" && (
          <div className="space-y-3">
            {/* Period filter */}
            <div className="flex bg-muted rounded-xl p-1 gap-0.5">
              {(["week", "month", "year"] as const).map(p => (
                <button
                  key={p}
                  onClick={() => setPeriodFilter(p)}
                  className={`flex-1 py-2 rounded-lg text-[10px] font-medium transition-all ${periodFilter === p ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"}`}
                >
                  {t[p]}
                </button>
              ))}
            </div>

            {/* Type filter */}
            <div className="flex gap-2 overflow-x-auto pb-1">
              {(["all", "sent", "received", "bills", "airtime"] as const).map(f => (
                <button
                  key={f}
                  onClick={() => setTxFilter(f)}
                  className={`shrink-0 px-3 py-1.5 rounded-full text-[10px] font-medium border transition-all ${txFilter === f ? "bg-primary text-primary-foreground border-primary" : "bg-card text-muted-foreground border-border"}`}
                >
                  {t[f]}
                </button>
              ))}
            </div>

            {/* Statistics summary */}
            <div className="rounded-xl border border-border bg-card p-3">
              <div className="flex items-center gap-2 mb-2">
                <BarChart3 size={14} className="text-primary" />
                <h4 className="text-xs font-semibold text-foreground">{t.statistics}</h4>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div>
                  <p className="text-[10px] text-muted-foreground">{t.sent}</p>
                  <p className="text-xs font-bold text-destructive">{filteredTransactions.filter(tx => tx.type === "sent").reduce((s, tx) => s + Number(tx.amount), 0).toLocaleString("fr-FR")} F</p>
                </div>
                <div>
                  <p className="text-[10px] text-muted-foreground">{t.received}</p>
                  <p className="text-xs font-bold text-success">{filteredTransactions.filter(tx => tx.type === "received").reduce((s, tx) => s + Number(tx.amount), 0).toLocaleString("fr-FR")} F</p>
                </div>
                <div>
                  <p className="text-[10px] text-muted-foreground">Total</p>
                  <p className="text-xs font-bold text-foreground">{filteredTransactions.length} tx</p>
                </div>
              </div>
            </div>

            {/* Export */}
            <button onClick={handleExportPDF} className="w-full py-2.5 rounded-xl bg-primary/10 text-primary font-medium text-xs flex items-center justify-center gap-2">
              <Download size={14} /> {t.exportPDF}
            </button>

            {/* Transaction list */}
            <div className="space-y-2">
              {filteredTransactions.slice(0, 30).map(tx => (
                <div key={tx.id} className="flex items-center gap-3 p-3 rounded-xl bg-card border border-border">
                  <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${tx.type === "received" ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive"}`}>
                    {tx.type === "received" ? <ArrowDownLeft size={16} /> : <ArrowUpRight size={16} />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-foreground truncate">{tx.description || tx.category}</p>
                    <p className="text-[10px] text-muted-foreground">{new Date(tx.created_at).toLocaleDateString(language === "fr" ? "fr-FR" : "en-US")} • {tx.category}</p>
                  </div>
                  <p className={`text-xs font-bold ${tx.type === "received" ? "text-success" : "text-foreground"}`}>
                    {tx.type === "received" ? "+" : "-"}{Number(tx.amount).toLocaleString("fr-FR")} F
                  </p>
                </div>
              ))}
              {filteredTransactions.length === 0 && <p className="text-xs text-muted-foreground text-center py-4">{t.noTx}</p>}
            </div>
          </div>
        )}

        {/* REPORTS */}
        {activeTab === "reports" && (
          <div className="space-y-3">
            <div className="rounded-xl border border-border bg-card p-4 space-y-3">
              <div className="flex items-center gap-2">
                <FileText size={16} className="text-primary" />
                <h3 className="text-sm font-semibold text-foreground">{t.generateReport}</h3>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2 rounded-lg bg-muted">
                  <span className="text-muted-foreground">{t.todayActivity}</span>
                  <p className="font-bold text-foreground">{stats.todayTxCount} tx</p>
                </div>
                <div className="p-2 rounded-lg bg-muted">
                  <span className="text-muted-foreground">{t.weekActivity}</span>
                  <p className="font-bold text-foreground">{stats.weekTxCount} tx</p>
                </div>
                <div className="p-2 rounded-lg bg-muted">
                  <span className="text-muted-foreground">{t.totalCommission}</span>
                  <p className="font-bold text-primary">{stats.commission.toLocaleString("fr-FR")} F</p>
                </div>
                <div className="p-2 rounded-lg bg-muted">
                  <span className="text-muted-foreground">{t.totalVolume}</span>
                  <p className="font-bold text-foreground">{stats.totalVolume.toLocaleString("fr-FR")} F</p>
                </div>
              </div>
              <button onClick={handleExportPDF} className="w-full py-3 rounded-xl gradient-primary text-primary-foreground font-semibold flex items-center justify-center gap-2 text-sm">
                <Download size={16} /> {t.exportPDF}
              </button>
            </div>

            <div className="p-3 rounded-xl bg-muted">
              <p className="text-[10px] text-muted-foreground text-center">
                {language === "fr"
                  ? "Le rapport PDF inclut le solde, les commissions, les clients et les dernières transactions filtrées."
                  : "The PDF report includes balance, commissions, clients and the latest filtered transactions."}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Scan Modal */}
      {scanMode && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-5"
          onClick={() => setScanMode(null)}
        >
          <motion.div
            initial={{ scale: 0.9 }}
            animate={{ scale: 1 }}
            onClick={e => e.stopPropagation()}
            className="w-full max-w-sm bg-card rounded-2xl p-6 space-y-4"
          >
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl gradient-primary flex items-center justify-center">
                <ScanLine size={24} className="text-primary-foreground" />
              </div>
              <div>
                <h3 className="font-heading font-bold text-foreground">
                  {scanMode === "collect" ? t.scanToCollect : t.scanToSend}
                </h3>
                <p className="text-[10px] text-muted-foreground">{t.scanQR}</p>
              </div>
            </div>

            {/* Simulated QR scanner area */}
            <div className="w-full aspect-square rounded-xl bg-muted flex items-center justify-center border-2 border-dashed border-primary/30">
              <ScanLine size={48} className="text-primary/40" />
            </div>

            <div>
              <label className="text-xs text-muted-foreground mb-1 block">{t.enterAmount}</label>
              <input
                type="number"
                value={scanAmount}
                onChange={e => setScanAmount(e.target.value)}
                placeholder="0"
                className="w-full px-4 py-3 rounded-xl bg-muted text-foreground text-lg font-bold text-center placeholder:text-muted-foreground/50 outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div className="flex gap-3">
              <button onClick={() => setScanMode(null)} className="flex-1 py-3 rounded-xl bg-muted text-foreground font-medium text-sm">
                {t.cancel}
              </button>
              <button onClick={handleConfirmScan} className="flex-1 py-3 rounded-xl gradient-primary text-primary-foreground font-semibold text-sm">
                {t.confirm}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}

      <AgencyLocator isOpen={showGPS} onClose={() => setShowGPS(false)} />
      <BottomNav />
    </div>
  );
};

export default AgentDashboard;
