import { useState, useMemo, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Lock, Plus, TrendingUp, Plane, GraduationCap, ShieldAlert, Briefcase,
  PiggyBank, Target, Check, Loader2, ArrowLeft, Unlock, Calendar, AlertCircle, History, Clock
} from "lucide-react";
import ServicePageLayout from "@/components/ServicePageLayout";
import { useLanguageStore } from "@/stores/languageStore";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { notifyVault } from "@/stores/notificationStore";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

type VaultCategory = {
  id: string;
  label: string;
  labelEn: string;
  icon: typeof Plane;
  color: string;
  desc: string;
  descEn: string;
};

interface SavedVault {
  id: string;
  name: string;
  target: number;
  current: number;
  category: string;
  maturityDate: Date | null;
  isLocked: boolean;
  status?: "active" | "withdrawn";
  withdrawnAt?: Date;
}

const categories: VaultCategory[] = [
  { id: "voyage", label: "Épargne Voyage", labelEn: "Travel Savings", icon: Plane, color: "bg-primary/10 text-primary", desc: "Économisez pour vos prochaines vacances", descEn: "Save for your next trip" },
  { id: "education", label: "Épargne Éducation", labelEn: "Education Savings", icon: GraduationCap, color: "bg-success/10 text-success", desc: "Préparez l'avenir scolaire", descEn: "Prepare for school" },
  { id: "urgence", label: "Fonds d'Urgence", labelEn: "Emergency Fund", icon: ShieldAlert, color: "bg-destructive/10 text-destructive", desc: "Protégez-vous contre les imprévus", descEn: "Protect against unexpected events" },
  { id: "business", label: "Épargne Business", labelEn: "Business Savings", icon: Briefcase, color: "bg-secondary/20 text-gold-dark", desc: "Investissez dans votre projet", descEn: "Invest in your project" },
  { id: "general", label: "Épargne Générale", labelEn: "General Savings", icon: PiggyBank, color: "bg-accent text-accent-foreground", desc: "Épargnez librement", descEn: "Save freely" },
  { id: "objectif", label: "Objectif Personnalisé", labelEn: "Custom Goal", icon: Target, color: "bg-muted text-muted-foreground", desc: "Fixez un objectif et épargnez", descEn: "Set a goal and save" },
];

const VAULT_STORAGE_KEY = "wind_vaults";
const VAULT_HISTORY_KEY = "wind_vault_history";

const loadVaults = (): SavedVault[] => {
  try {
    const raw = localStorage.getItem(VAULT_STORAGE_KEY);
    if (!raw) return defaultVaults();
    return JSON.parse(raw).map((v: any) => ({
      ...v,
      maturityDate: v.maturityDate ? new Date(v.maturityDate) : null,
      withdrawnAt: v.withdrawnAt ? new Date(v.withdrawnAt) : null,
    }));
  } catch {
    return defaultVaults();
  }
};

const loadHistory = (): SavedVault[] => {
  try {
    const raw = localStorage.getItem(VAULT_HISTORY_KEY);
    if (!raw) return [];
    return JSON.parse(raw).map((v: any) => ({
      ...v,
      maturityDate: v.maturityDate ? new Date(v.maturityDate) : null,
      withdrawnAt: v.withdrawnAt ? new Date(v.withdrawnAt) : null,
    }));
  } catch {
    return [];
  }
};

const defaultVaults = (): SavedVault[] => [
  { id: "v1", name: "Épargne voyage", target: 500000, current: 320000, category: "voyage", maturityDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), isLocked: true, status: "active" },
  { id: "v2", name: "Urgences", target: 200000, current: 200000, category: "urgence", maturityDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), isLocked: true, status: "active" },
  { id: "v3", name: "Éducation enfants", target: 150000, current: 45000, category: "education", maturityDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000), isLocked: true, status: "active" },
];

const saveVaults = (vaults: SavedVault[]) => {
  localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(vaults));
};

const saveHistory = (history: SavedVault[]) => {
  localStorage.setItem(VAULT_HISTORY_KEY, JSON.stringify(history));
};

const VaultPage = () => {
  const { language } = useLanguageStore();
  const { user } = useAuth();
  const [selectedCategory, setSelectedCategory] = useState<VaultCategory | null>(null);
  const [amount, setAmount] = useState("");
  const [goalName, setGoalName] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [step, setStep] = useState<"categories" | "form" | "confirm">("categories");
  const [recurring, setRecurring] = useState<"none" | "weekly" | "monthly">("none");
  const [recurringEnabled, setRecurringEnabled] = useState(false);
  const [maturityDate, setMaturityDate] = useState("");
  const [lockEnabled, setLockEnabled] = useState(false);
  const [withdrawingId, setWithdrawingId] = useState<string | null>(null);
  const [vaults, setVaults] = useState<SavedVault[]>([]);
  const [vaultHistory, setVaultHistory] = useState<SavedVault[]>([]);
  const [activeTab, setActiveTab] = useState<"active" | "history">("active");

  useEffect(() => {
    setVaults(loadVaults());
    setVaultHistory(loadHistory());
  }, []);

  const text = useMemo(() => language === "fr" ? {
    totalSaved: "Total épargné",
    myVaults: "Mes coffres",
    selectCategory: "Choisir une catégorie",
    amount: "Montant à épargner",
    placeholder: "Montant en FCFA",
    goalNameLabel: "Nom de l'objectif",
    goalNamePlaceholder: "Ex: Voyage à Paris",
    confirm: "Confirmer l'épargne",
    back: "Retour",
    summary: "Résumé",
    category: "Catégorie",
    saving: "Épargne en cours...",
    success: "Épargne ajoutée avec succès !",
    growth: "+12% ce mois",
    suggestedAmounts: "Montants suggérés",
    recurring: "Activer la récurrence",
    weekly: "Hebdo",
    monthly: "Mensuel",
    lockLabel: "Verrouiller jusqu'à la date",
    maturityDateLabel: "Date de maturité",
    withdraw: "Retirer",
    withdrawing: "Retrait en cours...",
    withdrawSuccess: "Retrait effectué !",
    matured: "Arrivé à maturité",
    locked: "Verrouillé",
    daysLeft: "j restants",
    cannotWithdraw: "Ce coffre est encore verrouillé jusqu'au",
    noLock: "Sans verrouillage",
    activeTab: "Actifs",
    historyTab: "Historique",
    noHistory: "Aucun coffre retiré",
    withdrawnOn: "Retiré le",
    totalWithdrawn: "Total retiré",
  } : {
    totalSaved: "Total saved",
    myVaults: "My vaults",
    selectCategory: "Select a category",
    amount: "Amount to save",
    placeholder: "Amount in FCFA",
    goalNameLabel: "Goal name",
    goalNamePlaceholder: "E.g: Trip to Paris",
    confirm: "Confirm savings",
    back: "Back",
    summary: "Summary",
    category: "Category",
    saving: "Saving...",
    success: "Savings added successfully!",
    growth: "+12% this month",
    suggestedAmounts: "Suggested amounts",
    recurring: "Enable recurring",
    weekly: "Weekly",
    monthly: "Monthly",
    lockLabel: "Lock until date",
    maturityDateLabel: "Maturity date",
    withdraw: "Withdraw",
    withdrawing: "Withdrawing...",
    withdrawSuccess: "Withdrawal successful!",
    matured: "Matured",
    locked: "Locked",
    daysLeft: "d left",
    cannotWithdraw: "This vault is locked until",
    noLock: "No lock",
    activeTab: "Active",
    historyTab: "History",
    noHistory: "No withdrawn vaults",
    withdrawnOn: "Withdrawn on",
    totalWithdrawn: "Total withdrawn",
  }, [language]);

  const suggestedAmounts = [5000, 10000, 25000, 50000, 100000];
  const totalSaved = vaults.reduce((s, v) => s + v.current, 0);
  const totalWithdrawn = vaultHistory.reduce((s, v) => s + v.current, 0);

  const isMatured = (vault: SavedVault) => {
    if (!vault.isLocked || !vault.maturityDate) return true;
    return new Date() >= vault.maturityDate;
  };

  const daysUntilMaturity = (vault: SavedVault) => {
    if (!vault.maturityDate) return null;
    const diff = vault.maturityDate.getTime() - Date.now();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  };

  const handleWithdraw = async (vault: SavedVault) => {
    if (!isMatured(vault)) {
      const dateStr = vault.maturityDate?.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
      toast.error(`${text.cannotWithdraw} ${dateStr}`);
      return;
    }
    setWithdrawingId(vault.id);
    
    if (user) {
      await supabase.from("transactions").insert({
        user_id: user.id,
        amount: vault.current,
        type: "received",
        category: "other",
        description: `Retrait coffre: ${vault.name}`,
      });

      const { data: walletData } = await supabase
        .from("wallets")
        .select("balance")
        .eq("user_id", user.id)
        .single();

      if (walletData) {
        await supabase
          .from("wallets")
          .update({ balance: walletData.balance + vault.current })
          .eq("user_id", user.id);
      }
    }

    await new Promise(r => setTimeout(r, 1200));
    
    // Move to history
    const withdrawnVault: SavedVault = {
      ...vault,
      status: "withdrawn",
      withdrawnAt: new Date(),
    };
    const newHistory = [withdrawnVault, ...vaultHistory];
    setVaultHistory(newHistory);
    saveHistory(newHistory);
    
    // Remove from active
    const updated = vaults.filter(v => v.id !== vault.id);
    setVaults(updated);
    saveVaults(updated);
    
    toast.success(`${text.withdrawSuccess} ${vault.current.toLocaleString("fr-FR")} FCFA crédités`);
    setWithdrawingId(null);
  };

  const handleConfirm = async () => {
    if (!amount || Number(amount) <= 0) {
      toast.error(language === "fr" ? "Montant invalide" : "Invalid amount");
      return;
    }
    setIsProcessing(true);
    await new Promise(r => setTimeout(r, 1500));

    const catLabel = language === "fr" ? selectedCategory!.label : selectedCategory!.labelEn;
    const newVault: SavedVault = {
      id: `v${Date.now()}`,
      name: goalName || catLabel,
      target: Number(amount),
      current: Number(amount),
      category: selectedCategory!.id,
      maturityDate: lockEnabled && maturityDate ? new Date(maturityDate) : null,
      isLocked: lockEnabled,
      status: "active",
    };

    const updated = [newVault, ...vaults];
    setVaults(updated);
    saveVaults(updated);

    if (user) {
      const { data: walletData } = await supabase
        .from("wallets")
        .select("balance")
        .eq("user_id", user.id)
        .single();
      if (walletData) {
        await supabase.from("wallets").update({ balance: Math.max(0, walletData.balance - Number(amount)) }).eq("user_id", user.id);
      }
      await supabase.from("transactions").insert({
        user_id: user.id,
        amount: Number(amount),
        type: "sent",
        category: "other",
        description: `Épargne coffre: ${newVault.name}`,
      });
    }

    notifyVault(catLabel, Number(amount));
    toast.success(text.success);
    setIsProcessing(false);
    setStep("categories");
    setAmount("");
    setSelectedCategory(null);
    setGoalName("");
    setLockEnabled(false);
    setMaturityDate("");
  };

  return (
    <ServicePageLayout title={language === "fr" ? "Coffre" : "Vault"} icon={Lock} iconColor="bg-muted text-muted-foreground">
      <div className="space-y-6">
        {/* Total saved header */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="gradient-primary rounded-2xl p-6 text-primary-foreground">
          <p className="text-sm opacity-80">{text.totalSaved}</p>
          <h2 className="text-3xl font-heading font-bold">{totalSaved.toLocaleString("fr-FR")} FCFA</h2>
          <div className="flex items-center gap-1 mt-2">
            <TrendingUp size={14} />
            <span className="text-xs opacity-70">{text.growth}</span>
          </div>
        </motion.div>

        <AnimatePresence mode="wait">
          {step === "categories" && (
            <motion.div key="categories" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-4">
              {/* Tabs for Active/History */}
              <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as "active" | "history")} className="w-full">
                <TabsList className="grid w-full grid-cols-2 bg-muted rounded-xl p-1">
                  <TabsTrigger value="active" className="rounded-lg text-sm font-medium data-[state=active]:bg-card data-[state=active]:shadow-sm">
                    <Lock size={14} className="mr-1.5" />
                    {text.activeTab} ({vaults.length})
                  </TabsTrigger>
                  <TabsTrigger value="history" className="rounded-lg text-sm font-medium data-[state=active]:bg-card data-[state=active]:shadow-sm">
                    <History size={14} className="mr-1.5" />
                    {text.historyTab} ({vaultHistory.length})
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="active" className="mt-4">
                  {/* Existing vaults */}
                  <div>
                    <h3 className="font-heading font-semibold text-foreground mb-3">{text.myVaults}</h3>
                    {vaults.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground text-sm">
                        {language === "fr" ? "Aucun coffre actif" : "No active vaults"}
                      </div>
                    ) : (
                      vaults.map((v) => {
                        const pct = Math.min(100, Math.round((v.current / v.target) * 100));
                        const cat = categories.find(c => c.id === v.category);
                        const matured = isMatured(v);
                        const days = daysUntilMaturity(v);
                        const isWithdrawing = withdrawingId === v.id;

                        return (
                          <motion.div key={v.id} layout className="p-4 rounded-xl bg-card border border-border mb-3">
                            <div className="flex items-center gap-3 mb-2">
                              {cat && (
                                <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${cat.color}`}>
                                  <cat.icon size={16} />
                                </div>
                              )}
                              <div className="flex-1 min-w-0">
                                <p className="font-medium text-foreground text-sm truncate">{v.name}</p>
                                <p className="text-xs text-muted-foreground">{v.current.toLocaleString("fr-FR")} / {v.target.toLocaleString("fr-FR")} F</p>
                              </div>
                              <div className="flex items-center gap-2">
                                {v.isLocked && v.maturityDate && (
                                  <div className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium ${matured ? "bg-success/10 text-success" : "bg-muted text-muted-foreground"}`}>
                                    {matured ? <Unlock size={9} /> : <Lock size={9} />}
                                    {matured ? text.matured : days !== null && days > 0 ? `${days}${text.daysLeft}` : text.locked}
                                  </div>
                                )}
                                <span className="text-xs font-semibold text-foreground">{pct}%</span>
                              </div>
                            </div>

                            <div className="h-2 rounded-full bg-muted overflow-hidden mb-3">
                              <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${pct}%` }}
                                transition={{ duration: 1, delay: 0.3 }}
                                className={`h-full rounded-full ${pct === 100 ? "bg-success" : "gradient-primary"}`}
                              />
                            </div>

                            {/* Withdraw button */}
                            {v.isLocked ? (
                              <div className="flex gap-2">
                                {matured ? (
                                  <button
                                    onClick={() => handleWithdraw(v)}
                                    disabled={isWithdrawing}
                                    className="flex-1 py-2 rounded-lg bg-success text-white text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-60 active:scale-95 transition-transform"
                                  >
                                    {isWithdrawing ? (
                                      <><Loader2 size={12} className="animate-spin" /> {text.withdrawing}</>
                                    ) : (
                                      <><Unlock size={12} /> {text.withdraw} {v.current.toLocaleString("fr-FR")} F</>
                                    )}
                                  </button>
                                ) : (
                                  <button
                                    onClick={() => {
                                      const dateStr = v.maturityDate?.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
                                      toast.info(`${text.cannotWithdraw} ${dateStr}`, { icon: <AlertCircle size={16} /> });
                                    }}
                                    className="flex-1 py-2 rounded-lg bg-muted text-muted-foreground text-xs font-medium flex items-center justify-center gap-1.5"
                                  >
                                    <Lock size={12} />
                                    {text.locked} — {v.maturityDate?.toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}
                                  </button>
                                )}
                              </div>
                            ) : (
                              <button
                                onClick={() => handleWithdraw(v)}
                                disabled={isWithdrawing}
                                className="w-full py-2 rounded-lg bg-primary/10 text-primary text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-60 active:scale-95 transition-transform"
                              >
                                {isWithdrawing ? (
                                  <><Loader2 size={12} className="animate-spin" /> {text.withdrawing}</>
                                ) : (
                                  <><Unlock size={12} /> {text.withdraw} {v.current.toLocaleString("fr-FR")} F</>
                                )}
                              </button>
                            )}
                          </motion.div>
                        );
                      })
                    )}
                  </div>
                </TabsContent>

                <TabsContent value="history" className="mt-4">
                  {/* Vault history */}
                  {vaultHistory.length === 0 ? (
                    <div className="text-center py-12">
                      <History size={40} className="mx-auto text-muted-foreground/30 mb-3" />
                      <p className="text-muted-foreground text-sm">{text.noHistory}</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {/* Total withdrawn summary */}
                      <div className="p-4 rounded-xl bg-success/10 border border-success/20 mb-4">
                        <div className="flex items-center gap-2 mb-1">
                          <Check size={14} className="text-success" />
                          <span className="text-xs text-muted-foreground">{text.totalWithdrawn}</span>
                        </div>
                        <p className="text-lg font-heading font-bold text-success">+{totalWithdrawn.toLocaleString("fr-FR")} FCFA</p>
                      </div>

                      {vaultHistory.map((v, i) => {
                        const cat = categories.find(c => c.id === v.category);
                        return (
                          <motion.div
                            key={v.id}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: i * 0.05 }}
                            className="p-4 rounded-xl bg-card border border-border"
                          >
                            <div className="flex items-center gap-3">
                              {cat && (
                                <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${cat.color} opacity-60`}>
                                  <cat.icon size={18} />
                                </div>
                              )}
                              <div className="flex-1 min-w-0">
                                <p className="font-medium text-foreground text-sm truncate">{v.name}</p>
                                <div className="flex items-center gap-2 mt-0.5">
                                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-success/10 text-success font-medium flex items-center gap-1">
                                    <Check size={9} /> Retiré
                                  </span>
                                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                                    <Clock size={10} />
                                    {v.withdrawnAt?.toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" })}
                                  </span>
                                </div>
                              </div>
                              <div className="text-right">
                                <p className="text-sm font-bold text-success">+{v.current.toLocaleString("fr-FR")}</p>
                                <p className="text-[10px] text-muted-foreground">FCFA</p>
                              </div>
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>
                  )}
                </TabsContent>
              </Tabs>

              {/* Category selection - only show when on active tab */}
              {activeTab === "active" && (
                <div>
                  <h3 className="font-heading font-semibold text-foreground mb-3">{text.selectCategory}</h3>
                  <div className="grid grid-cols-2 gap-3">
                    {categories.map((cat, i) => (
                      <motion.button
                        key={cat.id}
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: i * 0.05 }}
                        onClick={() => { setSelectedCategory(cat); setStep("form"); }}
                        className="p-4 rounded-xl bg-card border border-border hover:border-primary/30 transition-all text-left"
                      >
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-2 ${cat.color}`}>
                          <cat.icon size={18} />
                        </div>
                        <p className="text-sm font-medium text-foreground">{language === "fr" ? cat.label : cat.labelEn}</p>
                        <p className="text-[10px] text-muted-foreground mt-0.5">{language === "fr" ? cat.desc : cat.descEn}</p>
                      </motion.button>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {step === "form" && selectedCategory && (
            <motion.div key="form" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className="space-y-4">
              <button onClick={() => setStep("categories")} className="text-sm text-primary flex items-center gap-1">
                <ArrowLeft size={14} /> {text.back}
              </button>

              <div className="p-4 rounded-xl border border-border flex items-center gap-3">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${selectedCategory.color}`}>
                  <selectedCategory.icon size={22} />
                </div>
                <div>
                  <p className="font-semibold text-foreground">{language === "fr" ? selectedCategory.label : selectedCategory.labelEn}</p>
                  <p className="text-xs text-muted-foreground">{language === "fr" ? selectedCategory.desc : selectedCategory.descEn}</p>
                </div>
              </div>

              {selectedCategory.id === "objectif" && (
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1.5 block">{text.goalNameLabel}</label>
                  <input
                    type="text"
                    placeholder={text.goalNamePlaceholder}
                    value={goalName}
                    onChange={(e) => setGoalName(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-muted border-0 text-foreground placeholder:text-muted-foreground/50 focus:ring-2 focus:ring-primary outline-none"
                  />
                </div>
              )}

              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">{text.amount}</label>
                <input
                  type="number"
                  placeholder={text.placeholder}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full px-4 py-3.5 rounded-xl bg-muted border-0 text-foreground text-lg font-bold placeholder:text-muted-foreground/50 focus:ring-2 focus:ring-primary outline-none"
                />
              </div>

              <div>
                <p className="text-xs text-muted-foreground mb-2">{text.suggestedAmounts}</p>
                <div className="flex flex-wrap gap-2">
                  {suggestedAmounts.map((a) => (
                    <button
                      key={a}
                      onClick={() => setAmount(a.toString())}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${amount === a.toString() ? "gradient-primary text-primary-foreground" : "bg-muted text-foreground"}`}
                    >
                      {a.toLocaleString("fr-FR")} F
                    </button>
                  ))}
                </div>
              </div>

              {/* Lock / Maturity date */}
              <div className="p-4 rounded-xl bg-card border border-border space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-foreground">{text.lockLabel}</p>
                    <p className="text-xs text-muted-foreground">
                      {language === "fr" ? "Bloquer l'épargne jusqu'à une date" : "Lock savings until a date"}
                    </p>
                  </div>
                  <button
                    onClick={() => setLockEnabled(!lockEnabled)}
                    className={`w-12 h-7 rounded-full transition-colors relative ${lockEnabled ? "bg-primary" : "bg-muted"}`}
                  >
                    <div className={`w-5 h-5 rounded-full bg-white absolute top-1 transition-all ${lockEnabled ? "right-1" : "left-1"}`} />
                  </button>
                </div>
                {lockEnabled && (
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 flex items-center gap-1 block">
                      <Calendar size={10} /> {text.maturityDateLabel}
                    </label>
                    <input
                      type="date"
                      value={maturityDate}
                      min={new Date(Date.now() + 86400000).toISOString().slice(0, 10)}
                      onChange={(e) => setMaturityDate(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-muted border-0 text-foreground text-sm focus:ring-2 focus:ring-primary outline-none"
                    />
                  </div>
                )}
                {!lockEnabled && (
                  <p className="text-xs text-muted-foreground">{text.noLock} — retrait disponible immédiatement</p>
                )}
              </div>

              {/* Recurring savings toggle */}
              <div className="p-4 rounded-xl bg-card border border-border space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-foreground">{text.recurring}</p>
                    <p className="text-xs text-muted-foreground">
                      {language === "fr" ? "Épargnez automatiquement" : "Save automatically"}
                    </p>
                  </div>
                  <button
                    onClick={() => setRecurringEnabled(!recurringEnabled)}
                    className={`w-12 h-7 rounded-full transition-colors relative ${recurringEnabled ? "bg-primary" : "bg-muted"}`}
                  >
                    <div className={`w-5 h-5 rounded-full bg-white absolute top-1 transition-all ${recurringEnabled ? "right-1" : "left-1"}`} />
                  </button>
                </div>
                {recurringEnabled && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => setRecurring("weekly")}
                      className={`flex-1 py-2 rounded-lg text-xs font-medium transition-all ${recurring === "weekly" ? "gradient-primary text-primary-foreground" : "bg-muted text-foreground"}`}
                    >
                      {text.weekly}
                    </button>
                    <button
                      onClick={() => setRecurring("monthly")}
                      className={`flex-1 py-2 rounded-lg text-xs font-medium transition-all ${recurring === "monthly" ? "gradient-primary text-primary-foreground" : "bg-muted text-foreground"}`}
                    >
                      {text.monthly}
                    </button>
                  </div>
                )}
              </div>

              <button
                onClick={() => setStep("confirm")}
                disabled={!amount || Number(amount) <= 0}
                className="w-full py-4 rounded-xl gradient-primary text-primary-foreground font-semibold disabled:opacity-40"
              >
                {text.confirm}
              </button>
            </motion.div>
          )}

          {step === "confirm" && selectedCategory && (
            <motion.div key="confirm" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="space-y-4">
              <button onClick={() => setStep("form")} className="text-sm text-primary flex items-center gap-1">
                <ArrowLeft size={14} /> {text.back}
              </button>

              <div className="p-6 rounded-2xl bg-card border border-border space-y-4">
                <h3 className="font-heading font-bold text-foreground text-center">{text.summary}</h3>

                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">{text.category}</span>
                    <span className="text-sm font-medium text-foreground">{language === "fr" ? selectedCategory.label : selectedCategory.labelEn}</span>
                  </div>
                  {goalName && (
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">{text.goalNameLabel}</span>
                      <span className="text-sm font-medium text-foreground">{goalName}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">{text.amount}</span>
                    <span className="text-lg font-bold text-foreground">{Number(amount).toLocaleString("fr-FR")} FCFA</span>
                  </div>
                  {lockEnabled && maturityDate && (
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground flex items-center gap-1"><Lock size={12} /> {text.maturityDateLabel}</span>
                      <span className="text-sm font-medium text-primary">{new Date(maturityDate).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}</span>
                    </div>
                  )}
                  {recurringEnabled && (
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">{text.recurring}</span>
                      <span className="text-sm font-medium text-primary">{recurring === "weekly" ? text.weekly : text.monthly}</span>
                    </div>
                  )}
                </div>

                {lockEnabled && (
                  <div className="p-3 rounded-xl bg-primary/5 border border-primary/20 flex items-start gap-2">
                    <Lock size={14} className="text-primary mt-0.5 flex-shrink-0" />
                    <p className="text-xs text-muted-foreground">
                      {language === "fr"
                        ? "Ce coffre sera verrouillé. Aucun retrait ne sera possible avant la date de maturité."
                        : "This vault will be locked. No withdrawal will be possible before the maturity date."}
                    </p>
                  </div>
                )}

                <div className="pt-2 flex gap-3">
                  <button onClick={() => setStep("form")} className="flex-1 py-3 rounded-xl bg-muted text-foreground font-medium">
                    {text.back}
                  </button>
                  <button
                    onClick={handleConfirm}
                    disabled={isProcessing}
                    className="flex-1 py-3 rounded-xl gradient-primary text-primary-foreground font-semibold disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {isProcessing ? (
                      <><Loader2 size={16} className="animate-spin" /> {text.saving}</>
                    ) : (
                      <><Check size={16} /> {text.confirm}</>
                    )}
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </ServicePageLayout>
  );
};

export default VaultPage;
