import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Shield, Users, Wallet, Activity, FileCheck, TrendingUp, Search, X, Eye, ChevronRight, ArrowLeft, BarChart3, AlertTriangle, LineChart, Megaphone, Download, Filter, Calendar } from "lucide-react";
import AdminCharts from "@/components/admin/AdminCharts";
import AnnouncementsManager from "@/components/admin/AnnouncementsManager";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useLanguageStore } from "@/stores/languageStore";
import { toast } from "sonner";

type AdminTab = "overview" | "users" | "transactions" | "wallets" | "kyc" | "charts" | "announcements";

interface AdminStats {
  total_users: number;
  total_transactions: number;
  total_volume: number;
  total_wallets_balance: number;
  pending_kyc: number;
  verified_users: number;
}

const AdminDashboard = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { language } = useLanguageStore();
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [tab, setTab] = useState<AdminTab>("overview");
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [profiles, setProfiles] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [wallets, setWallets] = useState<any[]>([]);
  const [kycRequests, setKycRequests] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [txTypeFilter, setTxTypeFilter] = useState<"all" | "sent" | "received">("all");
  const [txCategoryFilter, setTxCategoryFilter] = useState<string>("all");
  const [txDateRange, setTxDateRange] = useState<"all" | "today" | "week" | "month">("all");
  const [txSearch, setTxSearch] = useState("");

  const t = useMemo(() => language === "fr" ? {
    title: "Administration",
    subtitle: "Gestion complète de la plateforme",
    overview: "Aperçu",
    users: "Utilisateurs",
    transactions: "Transactions",
    wallets: "Portefeuilles",
    kyc: "Vérification KYC",
    totalUsers: "Utilisateurs",
    totalTransactions: "Transactions",
    totalVolume: "Volume total",
    totalBalance: "Solde total",
    pendingKyc: "KYC en attente",
    verifiedUsers: "Vérifiés",
    search: "Rechercher un utilisateur...",
    name: "Nom",
    phone: "Téléphone",
    type: "Type",
    balance: "Solde",
    amount: "Montant",
    date: "Date",
    status: "Statut",
    details: "Détails",
    noAccess: "Accès refusé",
    noAccessDesc: "Vous n'avez pas les droits administrateur.",
    back: "Retour",
    verified: "Vérifié",
    pending: "En attente",
    document: "Document",
    approve: "Approuver",
    reject: "Rejeter",
  } : {
    title: "Administration",
    subtitle: "Full platform management",
    overview: "Overview",
    users: "Users",
    transactions: "Transactions",
    wallets: "Wallets",
    kyc: "KYC Verification",
    totalUsers: "Users",
    totalTransactions: "Transactions",
    totalVolume: "Total Volume",
    totalBalance: "Total Balance",
    pendingKyc: "Pending KYC",
    verifiedUsers: "Verified",
    search: "Search user...",
    name: "Name",
    phone: "Phone",
    type: "Type",
    balance: "Balance",
    amount: "Amount",
    date: "Date",
    status: "Status",
    details: "Details",
    noAccess: "Access Denied",
    noAccessDesc: "You don't have admin privileges.",
    back: "Back",
    verified: "Verified",
    pending: "Pending",
    document: "Document",
    approve: "Approve",
    reject: "Reject",
  }, [language]);

  useEffect(() => {
    if (!user) return;
    supabase.from("user_roles").select("role").eq("user_id", user.id).eq("role", "admin").maybeSingle()
      .then(({ data }) => {
        setIsAdmin(!!data);
        if (data) loadAdminData();
        else setLoading(false);
      });
  }, [user]);

  const loadAdminData = async () => {
    setLoading(true);
    const [statsRes, profilesRes, txRes, walletsRes, kycRes] = await Promise.all([
      supabase.rpc("admin_get_stats"),
      supabase.from("profiles").select("*").order("created_at", { ascending: false }).limit(100),
      supabase.from("transactions").select("*").order("created_at", { ascending: false }).limit(200),
      supabase.from("wallets").select("*"),
      supabase.from("kyc_requests").select("*").order("submitted_at", { ascending: false }),
    ]);
    if (statsRes.data) setStats(statsRes.data as unknown as AdminStats);
    if (profilesRes.data) setProfiles(profilesRes.data);
    if (txRes.data) setTransactions(txRes.data);
    if (walletsRes.data) setWallets(walletsRes.data);
    if (kycRes.data) setKycRequests(kycRes.data);
    setLoading(false);
  };

  const filteredProfiles = useMemo(() => {
    if (!searchQuery) return profiles;
    const q = searchQuery.toLowerCase();
    return profiles.filter(p => 
      p.full_name?.toLowerCase().includes(q) || 
      p.phone?.includes(q) || 
      p.id?.includes(q)
    );
  }, [profiles, searchQuery]);

  const getWalletForUser = (userId: string) => wallets.find(w => w.user_id === userId);
  const getUserTransactions = (userId: string) => transactions.filter(tx => tx.user_id === userId);

  const getFilteredAdminTx = () => {
    let filtered = [...transactions];
    if (txTypeFilter !== "all") filtered = filtered.filter(tx => tx.type === txTypeFilter);
    if (txCategoryFilter !== "all") filtered = filtered.filter(tx => tx.category === txCategoryFilter);
    if (txSearch) {
      const q = txSearch.toLowerCase();
      filtered = filtered.filter(tx => tx.description?.toLowerCase().includes(q) || tx.category?.toLowerCase().includes(q) || tx.user_id?.includes(q));
    }
    if (txDateRange !== "all") {
      const now = new Date();
      let start: Date;
      if (txDateRange === "today") start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      else if (txDateRange === "week") start = new Date(now.getTime() - 7 * 86400000);
      else start = new Date(now.getFullYear(), now.getMonth(), 1);
      filtered = filtered.filter(tx => new Date(tx.created_at) >= start);
    }
    return filtered;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-background max-w-md mx-auto flex flex-col items-center justify-center p-6 text-center">
        <div className="w-16 h-16 rounded-2xl bg-destructive/10 flex items-center justify-center mb-4">
          <AlertTriangle size={28} className="text-destructive" />
        </div>
        <h2 className="text-lg font-heading font-bold text-foreground mb-2">{t.noAccess}</h2>
        <p className="text-sm text-muted-foreground mb-6">{t.noAccessDesc}</p>
        <button onClick={() => navigate("/")} className="px-6 py-3 rounded-xl gradient-primary text-primary-foreground font-medium">
          {t.back}
        </button>
      </div>
    );
  }

  const statCards = [
    { icon: Users, label: t.totalUsers, value: stats?.total_users || 0, color: "bg-primary/10 text-primary" },
    { icon: Activity, label: t.totalTransactions, value: stats?.total_transactions || 0, color: "bg-success/10 text-success" },
    { icon: Wallet, label: t.totalBalance, value: `${(stats?.total_wallets_balance || 0).toLocaleString()} F`, color: "bg-secondary/20 text-secondary" },
    { icon: TrendingUp, label: t.totalVolume, value: `${(stats?.total_volume || 0).toLocaleString()} F`, color: "bg-accent text-accent-foreground" },
    { icon: FileCheck, label: t.pendingKyc, value: stats?.pending_kyc || 0, color: "bg-destructive/10 text-destructive" },
    { icon: Shield, label: t.verifiedUsers, value: stats?.verified_users || 0, color: "bg-success/10 text-success" },
  ];

  const tabs: { id: AdminTab; label: string; icon: any }[] = [
    { id: "overview", label: t.overview, icon: BarChart3 },
    { id: "users", label: t.users, icon: Users },
    { id: "transactions", label: t.transactions, icon: Activity },
    { id: "wallets", label: t.wallets, icon: Wallet },
    { id: "kyc", label: t.kyc, icon: FileCheck },
    { id: "charts" as AdminTab, label: language === "fr" ? "Graphiques" : "Charts", icon: LineChart },
    { id: "announcements" as AdminTab, label: language === "fr" ? "Annonces" : "Announcements", icon: Megaphone },
  ];

  return (
    <div className="min-h-screen bg-background max-w-2xl mx-auto pb-8">
      {/* Header */}
      <div className="px-5 pt-6 pb-4 sticky top-0 bg-background/95 backdrop-blur-lg z-40 border-b border-border/50">
        <div className="flex items-center gap-3 mb-4">
          <button onClick={() => navigate("/")} className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center">
            <ArrowLeft size={18} className="text-foreground" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <Shield size={18} className="text-primary" />
              <h1 className="text-lg font-heading font-bold text-foreground">{t.title}</h1>
            </div>
            <p className="text-[10px] text-muted-foreground">{t.subtitle}</p>
          </div>
        </div>

        <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
          {tabs.map(tb => (
            <button
              key={tb.id}
              onClick={() => setTab(tb.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-medium whitespace-nowrap transition-colors ${
                tab === tb.id ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
              }`}
            >
              <tb.icon size={12} />
              {tb.label}
            </button>
          ))}
        </div>
      </div>

      <div className="px-5 mt-4 space-y-4">
        {/* Overview */}
        {tab === "overview" && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              {statCards.map((card, i) => (
                <motion.div
                  key={card.label}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="p-4 rounded-xl bg-card border border-border"
                >
                  <div className={`w-10 h-10 rounded-xl ${card.color} flex items-center justify-center mb-2`}>
                    <card.icon size={18} />
                  </div>
                  <p className="text-lg font-heading font-bold text-foreground">{card.value}</p>
                  <p className="text-[10px] text-muted-foreground">{card.label}</p>
                </motion.div>
              ))}
            </div>

            <div className="p-4 rounded-xl bg-card border border-border">
              <h3 className="text-sm font-heading font-semibold text-foreground mb-3">
                {language === "fr" ? "Dernières transactions" : "Latest Transactions"}
              </h3>
              {transactions.slice(0, 5).map(tx => (
                <div key={tx.id} className="flex justify-between items-center py-2.5 border-b border-border/50 last:border-0">
                  <div>
                    <p className="text-xs font-medium text-foreground">{tx.description || tx.category}</p>
                    <p className="text-[10px] text-muted-foreground">{new Date(tx.created_at).toLocaleDateString()}</p>
                  </div>
                  <span className={`text-xs font-semibold ${tx.type === "received" ? "text-success" : "text-foreground"}`}>
                    {tx.type === "received" ? "+" : "-"}{Number(tx.amount).toLocaleString()} F
                  </span>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Users */}
        {tab === "users" && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.search}
                className="w-full pl-9 pr-4 py-3 rounded-xl bg-muted border-0 text-sm text-foreground placeholder:text-muted-foreground/50 focus:ring-2 focus:ring-primary outline-none"
              />
            </div>

            <p className="text-xs text-muted-foreground">{filteredProfiles.length} {t.users.toLowerCase()}</p>

            {filteredProfiles.map((profile, i) => {
              const wallet = getWalletForUser(profile.id);
              return (
                <motion.button
                  key={profile.id}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.02 }}
                  onClick={() => setSelectedUser(profile)}
                  className="w-full flex items-center gap-3 p-4 rounded-xl bg-card border border-border hover:border-primary/30 transition-colors text-left"
                >
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm">
                    {(profile.full_name || "?")[0]?.toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{profile.full_name || "—"}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-[10px] text-muted-foreground">{profile.phone || "—"}</span>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${
                        profile.account_type === "agent" ? "bg-secondary/20 text-secondary" :
                        profile.account_type === "enterprise" ? "bg-primary/10 text-primary" :
                        "bg-muted text-muted-foreground"
                      }`}>
                        {profile.account_type || "client"}
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-foreground">{wallet ? `${Number(wallet.balance).toLocaleString()} F` : "—"}</p>
                    {profile.is_verified && <span className="text-[10px] text-success">✓ {t.verified}</span>}
                  </div>
                  <ChevronRight size={14} className="text-muted-foreground" />
                </motion.button>
              );
            })}
          </motion.div>
        )}

        {/* Transactions */}
        {tab === "transactions" && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
            {/* Filters */}
            <div className="space-y-2">
              <div className="relative">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text" value={txSearch} onChange={e => setTxSearch(e.target.value)}
                  placeholder={language === "fr" ? "Rechercher une transaction..." : "Search transaction..."}
                  className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-muted text-sm text-foreground placeholder:text-muted-foreground/50 border-0 outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
                {(["all", "sent", "received"] as const).map(f => (
                  <button key={f} onClick={() => setTxTypeFilter(f)}
                    className={`px-3 py-1.5 rounded-full text-[10px] font-medium whitespace-nowrap ${txTypeFilter === f ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
                    {f === "all" ? (language === "fr" ? "Tout" : "All") : f === "sent" ? (language === "fr" ? "Envoyé" : "Sent") : (language === "fr" ? "Reçu" : "Received")}
                  </button>
                ))}
                <span className="w-px bg-border mx-1" />
                {(["all", "today", "week", "month"] as const).map(f => (
                  <button key={f} onClick={() => setTxDateRange(f)}
                    className={`px-3 py-1.5 rounded-full text-[10px] font-medium whitespace-nowrap ${txDateRange === f ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
                    {f === "all" ? "∞" : f === "today" ? (language === "fr" ? "Aujourd'hui" : "Today") : f === "week" ? (language === "fr" ? "Semaine" : "Week") : (language === "fr" ? "Mois" : "Month")}
                  </button>
                ))}
                <span className="w-px bg-border mx-1" />
                <select value={txCategoryFilter} onChange={e => setTxCategoryFilter(e.target.value)}
                  className="px-2 py-1 rounded-full text-[10px] font-medium bg-muted text-muted-foreground border-0 outline-none">
                  <option value="all">{language === "fr" ? "Catégorie" : "Category"}</option>
                  <option value="transfer">Transfer</option>
                  <option value="bill">Bill</option>
                  <option value="airtime">Airtime</option>
                  <option value="rewards">Rewards</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>

            {/* Export CSV */}
            <button onClick={() => {
              const filtered = getFilteredAdminTx();
              const csvHeader = "Date,Type,Category,Amount,Description,User ID\n";
              const csvRows = filtered.map(tx => 
                `"${new Date(tx.created_at).toLocaleString()}","${tx.type}","${tx.category}","${tx.amount}","${(tx.description || "").replace(/"/g, '""')}","${tx.user_id}"`
              ).join("\n");
              const blob = new Blob([csvHeader + csvRows], { type: "text/csv" });
              const url = URL.createObjectURL(blob);
              const link = document.createElement("a");
              link.href = url;
              link.download = `wind-transactions-${new Date().toISOString().slice(0, 10)}.csv`;
              link.click();
              URL.revokeObjectURL(url);
              toast.success(language === "fr" ? "CSV exporté" : "CSV exported");
            }}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-primary/10 text-primary text-xs font-medium hover:bg-primary/20 transition-colors"
            >
              <Download size={12} /> {language === "fr" ? "Exporter CSV" : "Export CSV"}
            </button>

            <p className="text-xs text-muted-foreground">{getFilteredAdminTx().length} {t.transactions.toLowerCase()}</p>

            {getFilteredAdminTx().map((tx, i) => (
              <motion.div
                key={tx.id}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.01 }}
                className="flex justify-between items-center p-3 rounded-xl bg-card border border-border"
              >
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-foreground truncate">{tx.description || tx.category}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <p className="text-[10px] text-muted-foreground">
                      {new Date(tx.created_at).toLocaleString()}
                    </p>
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-muted text-muted-foreground">{tx.category}</span>
                  </div>
                </div>
                <div className="text-right ml-2">
                  <span className={`text-sm font-semibold ${tx.type === "received" ? "text-success" : "text-foreground"}`}>
                    {tx.type === "received" ? "+" : "-"}{Number(tx.amount).toLocaleString()} F
                  </span>
                  <p className="text-[10px] text-muted-foreground">{tx.type}</p>
                </div>
              </motion.div>
            ))}
          </motion.div>
        )}

        {/* Wallets */}
        {tab === "wallets" && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-2">
            <p className="text-xs text-muted-foreground">{wallets.length} {t.wallets.toLowerCase()}</p>
            {wallets.map((w, i) => {
              const profile = profiles.find(p => p.id === w.user_id);
              return (
                <motion.div
                  key={w.id}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.02 }}
                  className="flex justify-between items-center p-3 rounded-xl bg-card border border-border"
                >
                  <div>
                    <p className="text-sm font-medium text-foreground">{profile?.full_name || w.user_id.slice(0, 8)}</p>
                    <p className="text-[10px] text-muted-foreground">{w.currency}</p>
                  </div>
                  <p className="text-sm font-bold text-foreground">{Number(w.balance).toLocaleString()} F</p>
                </motion.div>
              );
            })}
          </motion.div>
        )}

        {/* KYC */}
        {tab === "kyc" && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-2">
            <p className="text-xs text-muted-foreground">{kycRequests.length} {language === "fr" ? "demandes" : "requests"}</p>
            {kycRequests.length === 0 && (
              <div className="text-center py-8">
                <FileCheck size={32} className="mx-auto text-muted-foreground mb-2" />
                <p className="text-sm text-muted-foreground">{language === "fr" ? "Aucune demande KYC" : "No KYC requests"}</p>
              </div>
            )}
            {kycRequests.map((kyc, i) => {
              const profile = profiles.find(p => p.id === kyc.user_id);
              return (
                <motion.div
                  key={kyc.id}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.02 }}
                  className="p-4 rounded-xl bg-card border border-border space-y-2"
                >
                  <div className="flex justify-between items-center">
                    <p className="text-sm font-medium text-foreground">{profile?.full_name || kyc.user_id.slice(0, 8)}</p>
                    <span className={`text-[10px] px-2 py-1 rounded-full font-medium ${
                      kyc.status === "approved" ? "bg-success/10 text-success" :
                      kyc.status === "rejected" ? "bg-destructive/10 text-destructive" :
                      "bg-secondary/20 text-secondary"
                    }`}>
                      {kyc.status}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">{t.document}: {kyc.document_type}</p>
                  <p className="text-[10px] text-muted-foreground">{new Date(kyc.submitted_at).toLocaleString()}</p>
                </motion.div>
              );
            })}
          </motion.div>
        )}

        {/* Charts */}
        {tab === ("charts" as AdminTab) && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <AdminCharts transactions={transactions} profiles={profiles} />
          </motion.div>
        )}

        {/* Announcements */}
        {tab === ("announcements" as AdminTab) && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <AnnouncementsManager />
          </motion.div>
        )}
      </div>

      {/* User Detail Modal */}
      <AnimatePresence>
        {selectedUser && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/50 flex items-end justify-center"
            onClick={() => setSelectedUser(null)}
          >
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-card rounded-t-3xl max-h-[92vh] flex flex-col"
            >
              <div className="flex justify-center pt-3 pb-1 flex-shrink-0">
                <div className="w-10 h-1 rounded-full bg-muted-foreground/30" />
              </div>
              <div className="overflow-y-auto flex-1 px-6 pb-8 overscroll-contain">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-lg">
                      {(selectedUser.full_name || "?")[0]?.toUpperCase()}
                    </div>
                    <div>
                      <h3 className="font-heading font-bold text-foreground">{selectedUser.full_name || "—"}</h3>
                      <p className="text-xs text-muted-foreground">{selectedUser.phone} • {selectedUser.account_type || "client"}</p>
                    </div>
                  </div>
                  <button onClick={() => setSelectedUser(null)} className="w-9 h-9 rounded-full bg-muted flex items-center justify-center">
                    <X size={16} className="text-foreground" />
                  </button>
                </div>

                {/* User info */}
                <div className="rounded-xl bg-muted/50 border border-border divide-y divide-border mb-4">
                  {[
                    ["ID", selectedUser.id.slice(0, 12) + "..."],
                    [t.type, selectedUser.account_type || "client"],
                    [t.status, selectedUser.is_verified ? t.verified : t.pending],
                    [t.date, new Date(selectedUser.created_at).toLocaleDateString()],
                    [t.balance, `${Number(getWalletForUser(selectedUser.id)?.balance || 0).toLocaleString()} F`],
                  ].map(([label, value]) => (
                    <div key={String(label)} className="flex justify-between items-center px-3 py-2.5">
                      <span className="text-xs text-muted-foreground">{label}</span>
                      <span className="text-xs font-medium text-foreground">{value}</span>
                    </div>
                  ))}
                </div>

                {/* User transactions */}
                <h4 className="text-sm font-heading font-semibold text-foreground mb-2">{t.transactions}</h4>
                <div className="space-y-1.5">
                  {getUserTransactions(selectedUser.id).slice(0, 10).map(tx => (
                    <div key={tx.id} className="flex justify-between items-center p-2.5 rounded-lg bg-muted/50">
                      <div>
                        <p className="text-xs font-medium text-foreground">{tx.description || tx.category}</p>
                        <p className="text-[10px] text-muted-foreground">{new Date(tx.created_at).toLocaleDateString()}</p>
                      </div>
                      <span className={`text-xs font-semibold ${tx.type === "received" ? "text-success" : "text-foreground"}`}>
                        {tx.type === "received" ? "+" : "-"}{Number(tx.amount).toLocaleString()} F
                      </span>
                    </div>
                  ))}
                  {getUserTransactions(selectedUser.id).length === 0 && (
                    <p className="text-xs text-muted-foreground text-center py-4">{language === "fr" ? "Aucune transaction" : "No transactions"}</p>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AdminDashboard;
