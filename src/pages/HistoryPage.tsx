import { useState, useMemo, useEffect } from "react";
import { motion } from "framer-motion";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowLeft, Download, ArrowUpRight, ArrowDownLeft, Phone, ShoppingBag,
  TrendingUp, TrendingDown, X, Search, ChevronLeft, ChevronRight as ChevronR,
  Calendar, Wallet, CreditCard, Repeat, AlertCircle, Info
} from "lucide-react";
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, LineChart, Line, CartesianGrid, Legend, Area, AreaChart
} from "recharts";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useLanguageStore } from "@/stores/languageStore";
import jsPDF from "jspdf";
import { toast } from "sonner";

interface Transaction {
  id: string;
  type: string;
  description: string | null;
  amount: number;
  created_at: string;
  category: string;
  recipient: string | null;
  user_id: string;
}

const iconMap: Record<string, any> = { sent: ArrowUpRight, received: ArrowDownLeft, airtime: Phone, payment: ShoppingBag };
const colorMap: Record<string, string> = { sent: "bg-destructive/10 text-destructive", received: "bg-success/10 text-success", airtime: "bg-primary/10 text-primary", payment: "bg-secondary/20 text-gold-dark" };
const CHART_COLORS = ["hsl(211, 80%, 50%)", "hsl(43, 85%, 55%)", "hsl(152, 60%, 45%)", "hsl(0, 72%, 55%)", "hsl(280, 60%, 50%)", "hsl(30, 80%, 55%)"];

const HistoryPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const { language } = useLanguageStore();
  const [tab, setTab] = useState<"list" | "stats">("list");
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [monthOffset, setMonthOffset] = useState(0);

  const t = useMemo(() => language === "fr" ? {
    title: "Historique",
    transactions: "Transactions",
    statistics: "Statistiques",
    export: "Exporter",
    searchPlaceholder: "Rechercher montant, description...",
    all: "Tout",
    sent: "Envois",
    received: "Reçus",
    bills: "Factures",
    airtime: "Airtime",
    income: "Revenus",
    expenses: "Dépenses",
    noTx: "Aucune transaction",
    noTxType: "de type",
    loading: "Chargement...",
    transferDetail: "Détail du transfert",
    type: "Type",
    description: "Description",
    recipient: "Destinataire",
    category: "Catégorie",
    date: "Date",
    reference: "Référence",
    typeSent: "Envoi",
    typeReceived: "Réception",
    netBalance: "Solde net global",
    monthComparison: "Comparaison mensuelle",
    txThisMonth: "transaction(s) ce mois",
    trends6m: "Tendances sur 6 mois",
    categoryBreakdown: "Dépenses par catégorie",
    weeklyActivity: "Activité hebdomadaire",
    peak: "Pic",
    avgDailySpend: "Dépense moyenne / jour actif",
    avgDailySpendDesc: "Sur les jours avec au moins 1 transaction",
    catTransfer: "Transfert",
    catAirtime: "Airtime",
    catTransport: "Transport",
    catFood: "Alimentation",
    catBills: "Factures",
    catRewards: "Récompense",
    catReferral: "Parrainage",
    catOther: "Autre",
    chartIncome: "Revenus",
    chartExpenses: "Dépenses",
    chartNet: "Net",
    exportSuccess: "Rapport exporté",
    days: ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"],
    months: ["Jan", "Fév", "Mar", "Avr", "Mai", "Jun", "Jul", "Aoû", "Sep", "Oct", "Nov", "Déc"],
  } : {
    title: "History",
    transactions: "Transactions",
    statistics: "Statistics",
    export: "Export",
    searchPlaceholder: "Search amount, description...",
    all: "All",
    sent: "Sent",
    received: "Received",
    bills: "Bills",
    airtime: "Airtime",
    income: "Income",
    expenses: "Expenses",
    noTx: "No transactions",
    noTxType: "of type",
    loading: "Loading...",
    transferDetail: "Transfer Details",
    type: "Type",
    description: "Description",
    recipient: "Recipient",
    category: "Category",
    date: "Date",
    reference: "Reference",
    typeSent: "Sent",
    typeReceived: "Received",
    netBalance: "Net Global Balance",
    monthComparison: "Monthly Comparison",
    txThisMonth: "transaction(s) this month",
    trends6m: "6-Month Trends",
    categoryBreakdown: "Spending by Category",
    weeklyActivity: "Weekly Activity",
    peak: "Peak",
    avgDailySpend: "Average spend / active day",
    avgDailySpendDesc: "On days with at least 1 transaction",
    catTransfer: "Transfer",
    catAirtime: "Airtime",
    catTransport: "Transport",
    catFood: "Food",
    catBills: "Bills",
    catRewards: "Reward",
    catReferral: "Referral",
    catOther: "Other",
    chartIncome: "Income",
    chartExpenses: "Expenses",
    chartNet: "Net",
    exportSuccess: "Report exported",
    days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    months: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  }, [language]);

  const categoryBadgeMap: Record<string, { label: string; color: string; icon: any }> = {
    transfer: { label: t.catTransfer, color: "bg-primary/10 text-primary", icon: ArrowUpRight },
    airtime: { label: t.catAirtime, color: "bg-accent/20 text-accent-foreground", icon: Phone },
    transport: { label: t.catTransport, color: "bg-success/10 text-success", icon: CreditCard },
    food: { label: t.catFood, color: "bg-orange-100 text-orange-600", icon: ShoppingBag },
    bills: { label: t.catBills, color: "bg-destructive/10 text-destructive", icon: Wallet },
    rewards: { label: t.catRewards, color: "bg-primary/10 text-primary", icon: TrendingUp },
    referral: { label: t.catReferral, color: "bg-success/10 text-success", icon: Repeat },
    other: { label: t.catOther, color: "bg-muted text-muted-foreground", icon: AlertCircle },
  };

  const FILTER_OPTIONS = [
    { key: "all", label: t.all },
    { key: "sent", label: t.sent },
    { key: "received", label: t.received },
    { key: "payment", label: t.bills },
    { key: "airtime", label: t.airtime },
  ];

  useEffect(() => {
    if (!user) return;
    supabase
      .from("transactions")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        if (data) {
          setTransactions(data);
          const txId = searchParams.get("tx");
          if (txId) {
            const found = data.find(tx => tx.id === txId);
            if (found) setSelectedTx(found);
          }
        }
        setLoading(false);
      });
  }, [user, searchParams]);

  const filtered = useMemo(() => {
    let list = filter === "all" ? transactions : transactions.filter(tx => tx.type === filter);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(tx =>
        (tx.description || "").toLowerCase().includes(q) ||
        (tx.recipient || "").toLowerCase().includes(q) ||
        (tx.category || "").toLowerCase().includes(q) ||
        String(tx.amount).includes(q)
      );
    }
    return list;
  }, [transactions, filter, search]);

  const totalIn = useMemo(() => transactions.filter(tx => tx.type === "received").reduce((s, tx) => s + Number(tx.amount), 0), [transactions]);
  const totalOut = useMemo(() => transactions.filter(tx => tx.type !== "received").reduce((s, tx) => s + Number(tx.amount), 0), [transactions]);

  const categoryData = useMemo(() => {
    const cats: Record<string, { value: number; count: number }> = {};
    const expenseTxs = transactions.filter(tx => tx.type !== "received");
    const total = expenseTxs.reduce((s, tx) => s + Number(tx.amount), 0);
    expenseTxs.forEach(tx => {
      const cat = tx.category || "other";
      if (!cats[cat]) cats[cat] = { value: 0, count: 0 };
      cats[cat].value += Number(tx.amount);
      cats[cat].count += 1;
    });
    return Object.entries(cats)
      .map(([name, data]) => ({
        name: categoryBadgeMap[name]?.label || name,
        value: data.value,
        count: data.count,
        raw: name,
        percentage: total > 0 ? Math.round((data.value / total) * 100) : 0,
        icon: categoryBadgeMap[name]?.icon || AlertCircle,
      }))
      .sort((a, b) => b.value - a.value);
  }, [transactions, t]);

  const monthlyTrends = useMemo(() => {
    const now = new Date();
    return Array.from({ length: 6 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
      const monthStart = new Date(d.getFullYear(), d.getMonth(), 1);
      const monthEnd = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59);
      const monthTxs = transactions.filter(tx => {
        const td = new Date(tx.created_at);
        return td >= monthStart && td <= monthEnd;
      });
      const revenus = monthTxs.filter(tx => tx.type === "received").reduce((s, tx) => s + Number(tx.amount), 0);
      const depenses = monthTxs.filter(tx => tx.type !== "received").reduce((s, tx) => s + Number(tx.amount), 0);
      return { month: t.months[d.getMonth()], revenus, depenses, net: revenus - depenses, txCount: monthTxs.length };
    });
  }, [transactions, t]);

  const weeklyData = useMemo(() => {
    const dayStats: Record<number, { depenses: number; revenus: number; count: number }> = {};
    transactions.forEach(tx => {
      const d = new Date(tx.created_at);
      const dow = (d.getDay() + 6) % 7;
      if (!dayStats[dow]) dayStats[dow] = { depenses: 0, revenus: 0, count: 0 };
      if (tx.type === "received") dayStats[dow].revenus += Number(tx.amount);
      else dayStats[dow].depenses += Number(tx.amount);
      dayStats[dow].count += 1;
    });
    return t.days.map((day, i) => ({
      day,
      depenses: dayStats[i]?.depenses || 0,
      revenus: dayStats[i]?.revenus || 0,
      count: dayStats[i]?.count || 0,
      avgDepense: dayStats[i]?.count > 0 ? Math.round(dayStats[i].depenses / dayStats[i].count) : 0,
    }));
  }, [transactions, t]);

  const peakDay = useMemo(() => [...weeklyData].sort((a, b) => b.depenses - a.depenses)[0], [weeklyData]);

  const selectedMonthData = useMemo(() => {
    const now = new Date();
    const targetDate = new Date(now.getFullYear(), now.getMonth() - monthOffset, 1);
    const prevDate = new Date(now.getFullYear(), now.getMonth() - monthOffset - 1, 1);
    const getMonthStats = (date: Date) => {
      const start = new Date(date.getFullYear(), date.getMonth(), 1);
      const end = new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59);
      const txs = transactions.filter(tx => { const td = new Date(tx.created_at); return td >= start && td <= end; });
      const revenus = txs.filter(tx => tx.type === "received").reduce((s, tx) => s + Number(tx.amount), 0);
      const depenses = txs.filter(tx => tx.type !== "received").reduce((s, tx) => s + Number(tx.amount), 0);
      return { revenus, depenses, count: txs.length };
    };
    const current = getMonthStats(targetDate);
    const previous = getMonthStats(prevDate);
    const revChange = previous.revenus > 0 ? ((current.revenus - previous.revenus) / previous.revenus * 100) : 0;
    const depChange = previous.depenses > 0 ? ((current.depenses - previous.depenses) / previous.depenses * 100) : 0;
    return {
      label: `${t.months[targetDate.getMonth()]} ${targetDate.getFullYear()}`,
      prevLabel: `${t.months[prevDate.getMonth()]} ${prevDate.getFullYear()}`,
      current, previous,
      revChange: Math.round(revChange),
      depChange: Math.round(depChange),
    };
  }, [transactions, monthOffset, t]);

  const locale = language === "fr" ? "fr-FR" : "en-US";

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });
  };

  const handleExportPDF = () => {
    const doc = new jsPDF();
    const filterLabel = FILTER_OPTIONS.find(f => f.key === filter)?.label || t.all;

    doc.setFontSize(18);
    doc.text(`WinD - ${t.title}`, 20, 20);
    doc.setFontSize(11);
    doc.text(`${t.date}: ${new Date().toLocaleDateString(locale)}`, 20, 32);
    doc.text(`${language === "fr" ? "Filtre" : "Filter"}: ${filterLabel}`, 20, 40);
    doc.setFontSize(10);
    doc.text(`${t.income}: +${totalIn.toLocaleString()} FCFA`, 20, 55);
    doc.text(`${t.expenses}: -${totalOut.toLocaleString()} FCFA`, 20, 63);
    doc.text(`${t.netBalance}: ${(totalIn - totalOut).toLocaleString()} FCFA`, 20, 71);

    doc.setFontSize(12);
    doc.text(t.transactions, 20, 88);
    doc.setFontSize(9);

    filtered.slice(0, 30).forEach((tx, i) => {
      const y = 98 + i * 8;
      if (y > 275) return;
      const date = new Date(tx.created_at).toLocaleDateString(locale);
      const sign = tx.type === "received" ? "+" : "-";
      doc.text(`${date} | ${sign}${Number(tx.amount).toLocaleString()} FCFA | ${tx.description || tx.category}`, 20, y);
    });

    doc.save(`wind-${language === "fr" ? "releve" : "report"}-${filter}-${new Date().toISOString().slice(0, 10)}.pdf`);
    toast.success(t.exportSuccess);
  };

  return (
    <div className="min-h-screen bg-background max-w-md mx-auto pb-8">
      {/* Transaction detail modal */}
      {selectedTx && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed inset-0 z-50 bg-foreground/30 backdrop-blur-sm flex items-end justify-center"
          onClick={() => setSelectedTx(null)}
        >
          <motion.div
            initial={{ y: 300 }}
            animate={{ y: 0 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-card w-full max-w-md rounded-t-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-heading font-bold text-foreground text-lg">{t.transferDetail}</h3>
              <button onClick={() => setSelectedTx(null)} className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">
                <X size={16} className="text-muted-foreground" />
              </button>
            </div>
            <div className="text-center py-4">
              <div className={`w-14 h-14 rounded-xl mx-auto flex items-center justify-center mb-3 ${colorMap[selectedTx.type] || "bg-muted"}`}>
                {(() => { const Icon = iconMap[selectedTx.type] || ShoppingBag; return <Icon size={24} />; })()}
              </div>
              <p className={`text-3xl font-heading font-bold ${selectedTx.type === "received" ? "text-success" : "text-foreground"}`}>
                {selectedTx.type === "received" ? "+" : "-"}{Number(selectedTx.amount).toLocaleString()} FCFA
              </p>
            </div>
            <div className="space-y-3 bg-muted rounded-xl p-4">
              <div className="flex justify-between"><span className="text-xs text-muted-foreground">{t.type}</span><span className="text-sm font-medium text-foreground capitalize">{selectedTx.type === "sent" ? t.typeSent : selectedTx.type === "received" ? t.typeReceived : selectedTx.type}</span></div>
              {selectedTx.description && <div className="flex justify-between"><span className="text-xs text-muted-foreground">{t.description}</span><span className="text-sm font-medium text-foreground">{selectedTx.description}</span></div>}
              {selectedTx.recipient && <div className="flex justify-between"><span className="text-xs text-muted-foreground">{t.recipient}</span><span className="text-sm font-medium text-foreground">{selectedTx.recipient}</span></div>}
              <div className="flex justify-between">
                <span className="text-xs text-muted-foreground">{t.category}</span>
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${(categoryBadgeMap[selectedTx.category] || categoryBadgeMap.other).color}`}>
                  {(categoryBadgeMap[selectedTx.category] || categoryBadgeMap.other).label}
                </span>
              </div>
              <div className="flex justify-between"><span className="text-xs text-muted-foreground">{t.date}</span><span className="text-sm font-medium text-foreground">{formatDate(selectedTx.created_at)}</span></div>
              <div className="flex justify-between"><span className="text-xs text-muted-foreground">{t.reference}</span><span className="text-xs font-mono text-muted-foreground">{selectedTx.id.slice(0, 12)}</span></div>
            </div>
          </motion.div>
        </motion.div>
      )}

      <div className="px-5 pt-6 pb-4 sticky top-0 bg-background/80 backdrop-blur-lg z-40">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate(-1)} className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center active:scale-95 transition-transform">
              <ArrowLeft size={18} className="text-foreground" />
            </button>
            <h1 className="text-lg font-heading font-bold text-foreground">{t.title}</h1>
          </div>
          <button onClick={handleExportPDF} className="flex items-center gap-2 px-4 py-2 rounded-xl bg-primary/10 text-primary text-sm font-medium active:scale-95 transition-transform">
            <Download size={14} />
            {t.export}
          </button>
        </div>
        <div className="flex bg-muted rounded-xl p-1 mb-3">
          {(["list", "stats"] as const).map((tabKey) => (
            <button
              key={tabKey}
              onClick={() => setTab(tabKey)}
              className={`flex-1 py-2.5 rounded-lg text-sm font-medium transition-all ${tab === tabKey ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"}`}
            >
              {tabKey === "list" ? t.transactions : t.statistics}
            </button>
          ))}
        </div>
        {tab === "list" && (
          <div className="space-y-3">
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-muted text-sm text-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
              {FILTER_OPTIONS.map(f => (
                <button
                  key={f.key}
                  onClick={() => setFilter(f.key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${filter === f.key ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="px-5">
        {loading ? (
          <div className="text-center py-12 text-muted-foreground text-sm">{t.loading}</div>
        ) : tab === "list" ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-2">
            <div className="grid grid-cols-2 gap-3 mb-4">
              <div className="p-4 rounded-xl bg-success/10 border border-success/20">
                <div className="flex items-center gap-2 mb-1"><TrendingUp size={14} className="text-success" /><span className="text-xs text-muted-foreground">{t.income}</span></div>
                <p className="text-lg font-heading font-bold text-success">+{totalIn.toLocaleString()}</p>
              </div>
              <div className="p-4 rounded-xl bg-destructive/10 border border-destructive/20">
                <div className="flex items-center gap-2 mb-1"><TrendingDown size={14} className="text-destructive" /><span className="text-xs text-muted-foreground">{t.expenses}</span></div>
                <p className="text-lg font-heading font-bold text-destructive">-{totalOut.toLocaleString()}</p>
              </div>
            </div>

            {filtered.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">{t.noTx} {filter !== "all" ? `${t.noTxType} "${FILTER_OPTIONS.find(f => f.key === filter)?.label}"` : ""}</p>
            ) : (
              filtered.map((tx, i) => {
                const Icon = iconMap[tx.type] || ShoppingBag;
                const positive = tx.type === "received";
                const badge = categoryBadgeMap[tx.category] || categoryBadgeMap.other;
                return (
                  <motion.div
                    key={tx.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.03 }}
                    onClick={() => setSelectedTx(tx)}
                    className="flex items-center gap-3 p-3 rounded-xl hover:bg-muted/50 transition-colors cursor-pointer active:bg-muted"
                  >
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${colorMap[tx.type] || "bg-muted"}`}>
                      <Icon size={18} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{tx.description || tx.category}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${badge.color}`}>{badge.label}</span>
                        <span className="text-xs text-muted-foreground">{formatDate(tx.created_at)}</span>
                      </div>
                    </div>
                    <span className={`text-sm font-semibold ${positive ? "text-success" : "text-foreground"}`}>
                      {positive ? "+" : "-"}{Number(tx.amount).toLocaleString()}
                    </span>
                  </motion.div>
                );
              })
            )}
          </motion.div>
        ) : (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6 pt-4">
            {/* Global net balance */}
            <div className="text-center p-6 rounded-2xl gradient-primary text-primary-foreground">
              <p className="text-sm opacity-80">{t.netBalance}</p>
              <p className="text-3xl font-heading font-bold">{totalIn >= totalOut ? "+" : ""}{(totalIn - totalOut).toLocaleString()}</p>
              <p className="text-xs opacity-60 mt-1">FCFA</p>
            </div>

            {/* Month-over-month comparison */}
            <div className="bg-card border border-border rounded-2xl p-4 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-heading font-semibold text-foreground text-sm">{t.monthComparison}</h3>
                <div className="flex items-center gap-1">
                  <button onClick={() => setMonthOffset(o => o + 1)} className="w-7 h-7 rounded-lg bg-muted flex items-center justify-center active:scale-95">
                    <ChevronLeft size={14} className="text-muted-foreground" />
                  </button>
                  <span className="text-xs font-medium text-foreground px-2 min-w-[72px] text-center">{selectedMonthData.label}</span>
                  <button onClick={() => setMonthOffset(o => Math.max(0, o - 1))} disabled={monthOffset === 0} className="w-7 h-7 rounded-lg bg-muted flex items-center justify-center active:scale-95 disabled:opacity-40">
                    <ChevronR size={14} className="text-muted-foreground" />
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-success/10 space-y-1">
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wide">{t.income}</p>
                  <p className="text-base font-bold text-success">{selectedMonthData.current.revenus.toLocaleString()}</p>
                  <p className="text-[10px] text-muted-foreground">{selectedMonthData.prevLabel}: {selectedMonthData.previous.revenus.toLocaleString()}</p>
                  <div className={`text-[10px] font-semibold flex items-center gap-0.5 ${selectedMonthData.revChange >= 0 ? "text-success" : "text-destructive"}`}>
                    {selectedMonthData.revChange >= 0 ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
                    {selectedMonthData.revChange >= 0 ? "+" : ""}{selectedMonthData.revChange}%
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-destructive/10 space-y-1">
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wide">{t.expenses}</p>
                  <p className="text-base font-bold text-destructive">{selectedMonthData.current.depenses.toLocaleString()}</p>
                  <p className="text-[10px] text-muted-foreground">{selectedMonthData.prevLabel}: {selectedMonthData.previous.depenses.toLocaleString()}</p>
                  <div className={`text-[10px] font-semibold flex items-center gap-0.5 ${selectedMonthData.depChange <= 0 ? "text-success" : "text-destructive"}`}>
                    {selectedMonthData.depChange <= 0 ? <TrendingDown size={10} /> : <TrendingUp size={10} />}
                    {selectedMonthData.depChange >= 0 ? "+" : ""}{selectedMonthData.depChange}%
                  </div>
                </div>
              </div>
              <div className="text-center py-1">
                <p className="text-[10px] text-muted-foreground">{selectedMonthData.current.count} {t.txThisMonth}</p>
              </div>
            </div>

            {/* 6-month trend */}
            <div>
              <h3 className="font-heading font-semibold text-foreground mb-3 text-sm">{t.trends6m}</h3>
              <div className="h-52 bg-card rounded-xl p-3 border border-border">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={monthlyTrends} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorRevenus" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(152, 60%, 45%)" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="hsl(152, 60%, 45%)" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="colorDepenses" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(0, 72%, 55%)" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="hsl(0, 72%, 55%)" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "hsl(215, 12%, 50%)" }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 9, fill: "hsl(215, 12%, 50%)" }} tickFormatter={v => v >= 1000 ? `${Math.round(v / 1000)}k` : v} />
                    <Tooltip
                      contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "12px", fontSize: "11px" }}
                      formatter={(value: number, name: string) => [`${value.toLocaleString()} FCFA`, name === "revenus" ? t.chartIncome : t.chartExpenses]}
                    />
                    <Legend formatter={(v) => v === "revenus" ? t.chartIncome : t.chartExpenses} wrapperStyle={{ fontSize: "10px" }} />
                    <Area type="monotone" dataKey="revenus" stroke="hsl(152, 60%, 45%)" fillOpacity={1} fill="url(#colorRevenus)" strokeWidth={2} />
                    <Area type="monotone" dataKey="depenses" stroke="hsl(0, 72%, 55%)" fillOpacity={1} fill="url(#colorDepenses)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Category breakdown */}
            {categoryData.length > 0 && (
              <div>
                <h3 className="font-heading font-semibold text-foreground mb-4 text-sm">{t.categoryBreakdown}</h3>
                <div className="bg-card border border-border rounded-xl p-4">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="w-32 h-32 flex-shrink-0">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie data={categoryData} cx="50%" cy="50%" innerRadius={30} outerRadius={55} paddingAngle={3} dataKey="value">
                            {categoryData.map((_, i) => (<Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />))}
                          </Pie>
                          <Tooltip
                            contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "12px", fontSize: "11px" }}
                            formatter={(v: number) => [`${v.toLocaleString()} FCFA`]}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="flex-1 space-y-2">
                      {categoryData.slice(0, 4).map((cat, i) => {
                        const Icon = cat.icon;
                        return (
                          <div key={cat.name} className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }} />
                            <Icon size={12} className="text-muted-foreground" />
                            <span className="text-xs text-foreground flex-1 truncate">{cat.name}</span>
                            <span className="text-[10px] font-medium text-muted-foreground">{cat.percentage}%</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  <div className="space-y-2 border-t border-border pt-3">
                    {categoryData.map((cat, i) => {
                      const Icon = cat.icon;
                      return (
                        <div key={cat.raw} className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50 transition-colors">
                          <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: `${CHART_COLORS[i % CHART_COLORS.length]}20` }}>
                            <Icon size={14} style={{ color: CHART_COLORS[i % CHART_COLORS.length] }} />
                          </div>
                          <div className="flex-1">
                            <p className="text-xs font-medium text-foreground">{cat.name}</p>
                            <p className="text-[10px] text-muted-foreground">{cat.count} transaction(s)</p>
                          </div>
                          <div className="text-right">
                            <p className="text-xs font-semibold text-foreground">{cat.value.toLocaleString()} F</p>
                            <p className="text-[10px] text-muted-foreground">{cat.percentage}%</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Weekly activity */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-heading font-semibold text-foreground text-sm">{t.weeklyActivity}</h3>
                {peakDay && (
                  <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-primary/10">
                    <Info size={10} className="text-primary" />
                    <span className="text-[10px] text-primary font-medium">{t.peak}: {peakDay.day}</span>
                  </div>
                )}
              </div>
              <div className="bg-card border border-border rounded-xl p-4 space-y-4">
                <div className="h-40">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={weeklyData} barGap={2} margin={{ left: -20 }}>
                      <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "hsl(215, 12%, 50%)" }} />
                      <YAxis hide />
                      <Tooltip
                        contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "12px", fontSize: "12px" }}
                        formatter={(value: number, name: string) => [`${value.toLocaleString()} FCFA`, name === "depenses" ? t.expenses : t.income]}
                      />
                      <Bar dataKey="depenses" fill="hsl(0, 72%, 55%)" radius={[4, 4, 0, 0]} barSize={14} />
                      <Bar dataKey="revenus" fill="hsl(152, 60%, 45%)" radius={[4, 4, 0, 0]} barSize={14} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div className="grid grid-cols-7 gap-1">
                  {weeklyData.map((day) => (
                    <div key={day.day} className="text-center">
                      <p className="text-[9px] text-muted-foreground mb-1">{day.day}</p>
                      <div className={`h-1.5 rounded-full ${day.count > 0 ? "bg-primary" : "bg-muted"}`} style={{ opacity: day.count > 0 ? Math.min(1, 0.3 + (day.count / 10)) : 0.2 }} />
                      <p className="text-[8px] text-muted-foreground mt-1">{day.count}</p>
                    </div>
                  ))}
                </div>
                <div className="flex items-center gap-2 p-3 rounded-lg bg-muted/50">
                  <Calendar size={14} className="text-primary" />
                  <div className="flex-1">
                    <p className="text-xs text-foreground">{t.avgDailySpend}</p>
                    <p className="text-[10px] text-muted-foreground">{t.avgDailySpendDesc}</p>
                  </div>
                  <p className="text-sm font-bold text-foreground">
                    {Math.round(weeklyData.filter(d => d.count > 0).reduce((s, d) => s + d.avgDepense, 0) / Math.max(1, weeklyData.filter(d => d.count > 0).length)).toLocaleString()} F
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default HistoryPage;
