import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  ArrowUpRight, ArrowDownLeft, Phone, ShoppingBag,
  ChevronRight, PiggyBank, Bus, Star, Users, RefreshCw, X, Clock, Hash, CreditCard, Info, DollarSign
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useState, useCallback } from "react";
import { useLanguageStore } from "@/stores/languageStore";

interface Transaction {
  id: string;
  type: string;
  description: string | null;
  amount: number;
  created_at: string;
  category: string;
  recipient: string | null;
}

const iconMap: Record<string, any> = {
  sent: ArrowUpRight,
  received: ArrowDownLeft,
  airtime: Phone,
  payment: ShoppingBag,
  transport: Bus,
  vault: PiggyBank,
  rewards: Star,
  referral: Users,
};

const colorMap: Record<string, string> = {
  sent: "bg-destructive/10 text-destructive",
  received: "bg-success/10 text-success",
  airtime: "bg-primary/10 text-primary",
  payment: "bg-secondary/20 text-gold-dark",
  transport: "bg-success/10 text-success",
  vault: "bg-accent text-accent-foreground",
  rewards: "bg-primary/10 text-primary",
  referral: "bg-success/10 text-success",
};

const PAGE_SIZE = 5;

const TransactionList = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { language } = useLanguageStore();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);

  const t = language === "fr" ? {
    title: "Transactions récentes",
    noTx: "Aucune transaction pour le moment",
    firstSend: "Envoyer votre premier transfert →",
    seeAll: "Voir tout",
    seeMore: "Voir plus",
    justNow: "À l'instant",
    ago: "Il y a",
    min: "min",
    today: "Aujourd'hui",
    yesterday: "Hier",
    transfer: "Transfert",
    airtime: "Airtime",
    transport: "Transport",
    food: "Alimentation",
    bills: "Factures",
    reward: "Récompense",
    referral: "Parrainage",
    other: "Autre",
    txDetails: "Détails de la transaction",
    txNumber: "N° de transaction",
    dateTime: "Date et heure",
    amountLabel: "Montant",
    category: "Catégorie",
    recipient: "Destinataire",
    sender: "Expéditeur",
    status: "Statut",
    confirmed: "Confirmée",
    pending: "En attente",
    paymentMode: "Mode de paiement",
    wallet: "Portefeuille WinD",
    commission: "Commission",
    free: "Gratuit",
    close: "Fermer",
  } : {
    title: "Recent Transactions",
    noTx: "No transactions yet",
    firstSend: "Send your first transfer →",
    seeAll: "See all",
    seeMore: "See more",
    justNow: "Just now",
    ago: "",
    min: "min ago",
    today: "Today",
    yesterday: "Yesterday",
    transfer: "Transfer",
    airtime: "Airtime",
    transport: "Transport",
    food: "Food",
    bills: "Bills",
    reward: "Reward",
    referral: "Referral",
    other: "Other",
    txDetails: "Transaction Details",
    txNumber: "Transaction ID",
    dateTime: "Date & Time",
    amountLabel: "Amount",
    category: "Category",
    recipient: "Recipient",
    sender: "Sender",
    status: "Status",
    confirmed: "Confirmed",
    pending: "Pending",
    paymentMode: "Payment Method",
    wallet: "WinD Wallet",
    commission: "Commission",
    free: "Free",
    close: "Close",
  };

  const categoryBadgeMap: Record<string, { label: string; color: string }> = {
    transfer: { label: t.transfer, color: "bg-primary/10 text-primary" },
    airtime: { label: t.airtime, color: "bg-accent/20 text-accent-foreground" },
    transport: { label: t.transport, color: "bg-success/10 text-success" },
    food: { label: t.food, color: "bg-secondary/20 text-secondary-foreground" },
    bills: { label: t.bills, color: "bg-destructive/10 text-destructive" },
    rewards: { label: t.reward, color: "bg-primary/10 text-primary" },
    referral: { label: t.referral, color: "bg-success/10 text-success" },
    other: { label: t.other, color: "bg-muted text-muted-foreground" },
  };

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    if (diff < 60000) return t.justNow;
    if (diff < 3600000) return language === "fr" ? `${t.ago} ${Math.floor(diff / 60000)}${t.min}` : `${Math.floor(diff / 60000)} ${t.min}`;
    const locale = language === "fr" ? "fr-FR" : "en-US";
    if (diff < 86400000) return `${t.today}, ${d.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" })}`;
    if (diff < 172800000) return `${t.yesterday}, ${d.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" })}`;
    return d.toLocaleDateString(locale, { day: "numeric", month: "short" });
  };

  const formatFullDate = (dateStr: string) => {
    const d = new Date(dateStr);
    const locale = language === "fr" ? "fr-FR" : "en-US";
    return d.toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" }) + " " + d.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  };

  const fetchTransactions = useCallback(async (pageNum = 0, isRefresh = false) => {
    if (!user) return;
    if (isRefresh) setRefreshing(true);
    const from = pageNum * PAGE_SIZE;
    const to = from + PAGE_SIZE - 1;
    const { data, count } = await supabase
      .from("transactions")
      .select("*", { count: "exact" })
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .range(from, to);
    if (data) {
      setTransactions(pageNum === 0 ? data : (prev) => [...prev, ...data]);
      setHasMore((count || 0) > (pageNum + 1) * PAGE_SIZE);
      setPage(pageNum);
    }
    setLoading(false);
    setRefreshing(false);
  }, [user]);

  useEffect(() => { fetchTransactions(0); }, [fetchTransactions]);

  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel("transactions-home")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "transactions", filter: `user_id=eq.${user.id}` }, () => fetchTransactions(0, true))
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user, fetchTransactions]);

  const TransactionSkeleton = () => (
    <div className="flex items-center gap-3 p-3 rounded-xl">
      <div className="w-10 h-10 rounded-xl bg-muted animate-pulse" />
      <div className="flex-1 space-y-1.5">
        <div className="h-3.5 w-28 bg-muted rounded animate-pulse" />
        <div className="h-2.5 w-20 bg-muted rounded animate-pulse" />
      </div>
      <div className="h-3.5 w-14 bg-muted rounded animate-pulse" />
    </div>
  );

  if (loading) {
    return (
      <div className="space-y-2">
        <h3 className="font-heading font-semibold text-foreground">{t.title}</h3>
        {[1, 2, 3].map(i => <TransactionSkeleton key={i} />)}
      </div>
    );
  }

  if (transactions.length === 0) {
    return (
      <div className="space-y-2">
        <h3 className="font-heading font-semibold text-foreground">{t.title}</h3>
        <div className="text-center py-10 space-y-2">
          <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center mx-auto">
            <ArrowUpRight size={24} className="text-muted-foreground" />
          </div>
          <p className="text-sm text-muted-foreground">{t.noTx}</p>
          <button onClick={() => navigate("/send")} className="text-sm text-primary font-medium">{t.firstSend}</button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-heading font-semibold text-foreground">{t.title}</h3>
        <div className="flex items-center gap-2">
          {refreshing && <RefreshCw size={14} className="text-muted-foreground animate-spin" />}
          <button onClick={() => navigate("/history")} className="flex items-center gap-1 text-xs font-medium text-primary active:scale-95 transition-transform">
            {t.seeAll} <ChevronRight size={14} />
          </button>
        </div>
      </div>
      <AnimatePresence>
        {transactions.map((tx, i) => {
          const catIcon = tx.category as keyof typeof iconMap;
          const typeIcon = tx.type as keyof typeof iconMap;
          const Icon = iconMap[catIcon] || iconMap[typeIcon] || ShoppingBag;
          const iconColor = colorMap[catIcon] || colorMap[typeIcon] || "bg-muted text-muted-foreground";
          const positive = tx.type === "received";
          const label = tx.description || tx.recipient || tx.category;
          const badge = categoryBadgeMap[tx.category] || categoryBadgeMap.other;
          return (
            <motion.div
              key={tx.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ delay: i * 0.04, duration: 0.2 }}
              onClick={() => setSelectedTx(tx)}
              className="flex items-center gap-3 p-3 rounded-xl hover:bg-muted/50 transition-colors cursor-pointer active:bg-muted"
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${iconColor}`}>
                <Icon size={18} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground truncate">{label}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${badge.color}`}>{badge.label}</span>
                  <span className="text-xs text-muted-foreground">{formatDate(tx.created_at)}</span>
                </div>
              </div>
              <span className={`text-sm font-semibold flex-shrink-0 ${positive ? "text-success" : "text-foreground"}`}>
                {positive ? "+" : "-"}{Number(tx.amount).toLocaleString("fr-FR")}
              </span>
            </motion.div>
          );
        })}
      </AnimatePresence>
      {hasMore && (
        <button
          onClick={() => fetchTransactions(page + 1)}
          className="w-full py-2.5 rounded-xl bg-muted text-muted-foreground text-sm font-medium hover:text-foreground transition-colors flex items-center justify-center gap-2 active:scale-95 transition-transform"
        >
          {t.seeMore} <ChevronRight size={14} />
        </button>
      )}

      {/* Transaction Detail Modal */}
      <AnimatePresence>
        {selectedTx && (() => {
          const catIcon = selectedTx.category as keyof typeof iconMap;
          const typeIcon = selectedTx.type as keyof typeof iconMap;
          const Icon = iconMap[catIcon] || iconMap[typeIcon] || ShoppingBag;
          const iconColor = colorMap[catIcon] || colorMap[typeIcon] || "bg-muted text-muted-foreground";
          const positive = selectedTx.type === "received";
          const badge = categoryBadgeMap[selectedTx.category] || categoryBadgeMap.other;

          return (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-black/50 flex items-end justify-center"
              onClick={() => setSelectedTx(null)}
            >
              <motion.div
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                transition={{ type: "spring", damping: 25 }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-md bg-card rounded-t-3xl max-h-[85vh] flex flex-col"
              >
                <div className="flex justify-center pt-3 pb-1 flex-shrink-0">
                  <div className="w-10 h-1 rounded-full bg-muted-foreground/30" />
                </div>

                <div className="overflow-y-auto flex-1 px-6 pb-8">
                  {/* Header */}
                  <div className="flex items-center justify-between mb-5">
                    <h3 className="font-heading font-bold text-foreground">{t.txDetails}</h3>
                    <button onClick={() => setSelectedTx(null)} className="w-9 h-9 rounded-full bg-muted flex items-center justify-center">
                      <X size={16} className="text-foreground" />
                    </button>
                  </div>

                  {/* Amount hero */}
                  <div className="text-center mb-5">
                    <div className={`w-16 h-16 rounded-2xl mx-auto flex items-center justify-center mb-3 ${iconColor}`}>
                      <Icon size={28} />
                    </div>
                    <p className={`text-3xl font-heading font-bold ${positive ? "text-success" : "text-foreground"}`}>
                      {positive ? "+" : "-"}{Number(selectedTx.amount).toLocaleString("fr-FR")} FCFA
                    </p>
                    <span className={`text-xs px-2.5 py-1 rounded-full font-medium mt-2 inline-block ${badge.color}`}>
                      {badge.label}
                    </span>
                  </div>

                  {/* Details */}
                  <div className="rounded-xl bg-muted/50 border border-border divide-y divide-border mb-4">
                    <div className="flex items-center gap-3 px-4 py-3">
                      <Hash size={14} className="text-muted-foreground" />
                      <div className="flex-1">
                        <p className="text-[10px] text-muted-foreground">{t.txNumber}</p>
                        <p className="text-xs font-mono text-foreground">{selectedTx.id.slice(0, 8).toUpperCase()}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 px-4 py-3">
                      <Clock size={14} className="text-muted-foreground" />
                      <div className="flex-1">
                        <p className="text-[10px] text-muted-foreground">{t.dateTime}</p>
                        <p className="text-xs text-foreground">{formatFullDate(selectedTx.created_at)}</p>
                      </div>
                    </div>
                    {selectedTx.recipient && (
                      <div className="flex items-center gap-3 px-4 py-3">
                        <ArrowUpRight size={14} className="text-muted-foreground" />
                        <div className="flex-1">
                          <p className="text-[10px] text-muted-foreground">{positive ? t.sender : t.recipient}</p>
                          <p className="text-xs text-foreground">{selectedTx.recipient}</p>
                        </div>
                      </div>
                    )}
                    {selectedTx.description && (
                      <div className="flex items-center gap-3 px-4 py-3">
                        <Info size={14} className="text-muted-foreground" />
                        <div className="flex-1">
                          <p className="text-[10px] text-muted-foreground">Description</p>
                          <p className="text-xs text-foreground">{selectedTx.description}</p>
                        </div>
                      </div>
                    )}
                    <div className="flex items-center gap-3 px-4 py-3">
                      <CreditCard size={14} className="text-muted-foreground" />
                      <div className="flex-1">
                        <p className="text-[10px] text-muted-foreground">{t.paymentMode}</p>
                        <p className="text-xs text-foreground">{t.wallet}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 px-4 py-3">
                      <DollarSign size={14} className="text-muted-foreground" />
                      <div className="flex-1">
                        <p className="text-[10px] text-muted-foreground">{t.commission}</p>
                        <p className="text-xs text-success font-medium">{t.free}</p>
                      </div>
                    </div>
                  </div>

                  {/* Status */}
                  <div className="p-3 rounded-xl bg-success/10 border border-success/20 flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-success" />
                    <span className="text-xs font-medium text-success">{t.status}: {t.confirmed}</span>
                  </div>

                  <button
                    onClick={() => setSelectedTx(null)}
                    className="w-full py-3.5 rounded-xl bg-muted text-foreground text-sm font-medium mt-4"
                  >
                    {t.close}
                  </button>
                </div>
              </motion.div>
            </motion.div>
          );
        })()}
      </AnimatePresence>
    </div>
  );
};


export default TransactionList;
