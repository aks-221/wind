import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Landmark, ArrowUpRight, ArrowDownLeft, Building2, ArrowLeft, Check, Loader2, X, Plus, CreditCard, AlertCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useLanguageStore } from "@/stores/languageStore";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { notifyPayment } from "@/stores/notificationStore";

type BankView = "main" | "to-bank" | "from-bank" | "link-bank";

const senegalBanks = [
  { name: "CBAO Groupe Attijariwafa", code: "CBAO" },
  { name: "BHS (Banque de l'Habitat)", code: "BHS" },
  { name: "BICIS (BNP Paribas)", code: "BICIS" },
  { name: "Société Générale Sénégal", code: "SGBS" },
  { name: "Ecobank Sénégal", code: "ECO" },
  { name: "BOA Sénégal", code: "BOA" },
  { name: "UBA Sénégal", code: "UBA" },
  { name: "Banque Atlantique", code: "BA" },
  { name: "Coris Bank", code: "CORIS" },
];

const BankPage = () => {
  const navigate = useNavigate();
  const { language } = useLanguageStore();
  const { user } = useAuth();
  const [view, setView] = useState<BankView>("main");
  const [amount, setAmount] = useState("");
  const [selectedBank, setSelectedBank] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [linkedBanks, setLinkedBanks] = useState([
    { name: "CBAO", account: "****4521", balance: "350,000 FCFA", full: "SN08 SN0001 00002 012345678901 23" },
    { name: "BHS", account: "****7832", balance: "1,200,000 FCFA", full: "SN08 SN0002 00001 098765432109 45" },
  ]);
  const [showLinkSuccess, setShowLinkSuccess] = useState(false);

  const t = useMemo(() => language === "fr" ? {
    title: "Banque",
    toBank: "Vers banque",
    toBankDesc: "Transférer vers votre compte bancaire",
    fromBank: "Depuis banque",
    fromBankDesc: "Alimenter votre portefeuille",
    linkBank: "Lier un compte",
    linkBankDesc: "Connecter un nouveau compte bancaire",
    linkedAccounts: "Comptes liés",
    selectBank: "Sélectionner une banque",
    accountNumber: "Numéro de compte / IBAN",
    accountPlaceholder: "SN08 XXXX XXXX XXXX XXXX XXXX XX",
    amount: "Montant",
    amountPlaceholder: "Montant en FCFA",
    transfer: "Transférer",
    feed: "Alimenter",
    link: "Lier le compte",
    back: "Retour",
    processing: "Traitement en cours...",
    successToBank: "Transfert vers banque effectué !",
    successFromBank: "Portefeuille alimenté avec succès !",
    successLink: "Compte bancaire lié avec succès !",
    selectLinked: "Choisir un compte lié",
    fees: "Frais : 1%",
    estimatedTime: "Délai : 1-2 jours ouvrés",
    instant: "Instantané",
    noLinked: "Aucun compte lié",
    linkFirst: "Liez un compte bancaire d'abord",
  } : {
    title: "Bank",
    toBank: "To bank",
    toBankDesc: "Transfer to your bank account",
    fromBank: "From bank",
    fromBankDesc: "Fund your wallet",
    linkBank: "Link account",
    linkBankDesc: "Connect a new bank account",
    linkedAccounts: "Linked accounts",
    selectBank: "Select a bank",
    accountNumber: "Account number / IBAN",
    accountPlaceholder: "SN08 XXXX XXXX XXXX XXXX XXXX XX",
    amount: "Amount",
    amountPlaceholder: "Amount in FCFA",
    transfer: "Transfer",
    feed: "Fund",
    link: "Link account",
    back: "Back",
    processing: "Processing...",
    successToBank: "Bank transfer completed!",
    successFromBank: "Wallet funded successfully!",
    successLink: "Bank account linked successfully!",
    selectLinked: "Choose a linked account",
    fees: "Fees: 1%",
    estimatedTime: "ETA: 1-2 business days",
    instant: "Instant",
    noLinked: "No linked accounts",
    linkFirst: "Link a bank account first",
  }, [language]);

  const suggestedAmounts = [5000, 10000, 25000, 50000, 100000];

  const handleTransferToBank = async () => {
    if (!amount || !selectedBank) return;
    setIsProcessing(true);
    await new Promise(r => setTimeout(r, 2000));
    
    if (user) {
      const { error } = await supabase.from("transactions").insert({
        user_id: user.id,
        amount: Number(amount),
        type: "sent",
        category: "bank_transfer",
        description: `Retrait vers ${selectedBank}`,
        recipient: selectedBank,
      });
      if (!error) {
        await supabase.from("wallets").update({ balance: undefined }).eq("user_id", user.id);
      }
    }
    
    notifyPayment(`Retrait ${selectedBank}`, Number(amount));
    toast.success(t.successToBank);
    setIsProcessing(false);
    setView("main");
    setAmount("");
    setSelectedBank("");
  };

  const handleTransferFromBank = async () => {
    if (!amount || !selectedBank) return;
    setIsProcessing(true);
    await new Promise(r => setTimeout(r, 1500));
    
    if (user) {
      await supabase.from("transactions").insert({
        user_id: user.id,
        amount: Number(amount),
        type: "received",
        category: "bank_transfer",
        description: `Dépôt depuis ${selectedBank}`,
      });
    }
    
    notifyPayment(`Dépôt ${selectedBank}`, Number(amount));
    toast.success(t.successFromBank);
    setIsProcessing(false);
    setView("main");
    setAmount("");
    setSelectedBank("");
  };

  const handleLinkBank = async () => {
    if (!selectedBank || !accountNumber) return;
    setIsProcessing(true);
    await new Promise(r => setTimeout(r, 2000));
    
    const bankName = senegalBanks.find(b => b.code === selectedBank)?.code || selectedBank;
    const lastFour = accountNumber.replace(/\s/g, "").slice(-4);
    setLinkedBanks(prev => [...prev, {
      name: bankName,
      account: `****${lastFour}`,
      balance: "— FCFA",
      full: accountNumber,
    }]);
    
    toast.success(t.successLink);
    setShowLinkSuccess(true);
    setIsProcessing(false);
    setTimeout(() => {
      setShowLinkSuccess(false);
      setView("main");
      setSelectedBank("");
      setAccountNumber("");
    }, 2000);
  };

  const bankActions = [
    { icon: ArrowUpRight, label: t.toBank, desc: t.toBankDesc, action: () => setView("to-bank") },
    { icon: ArrowDownLeft, label: t.fromBank, desc: t.fromBankDesc, action: () => setView("from-bank") },
    { icon: Building2, label: t.linkBank, desc: t.linkBankDesc, action: () => setView("link-bank") },
  ];

  return (
    <div className="min-h-screen bg-background max-w-md mx-auto">
      <motion.header
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center gap-3 px-5 pt-6 pb-4 sticky top-0 bg-background/80 backdrop-blur-lg z-40"
      >
        <button
          onClick={() => view === "main" ? navigate(-1) : setView("main")}
          className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center active:scale-95 transition-transform"
        >
          <ArrowLeft size={18} className="text-foreground" />
        </button>
        <div className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center text-accent-foreground">
          <Landmark size={20} />
        </div>
        <h1 className="text-lg font-heading font-bold text-foreground">
          {view === "main" ? t.title : view === "to-bank" ? t.toBank : view === "from-bank" ? t.fromBank : t.linkBank}
        </h1>
      </motion.header>

      <div className="px-5 pb-8">
        <AnimatePresence mode="wait">
          {/* Main view */}
          {view === "main" && (
            <motion.div key="main" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-6">
              <div className="space-y-3">
                {bankActions.map((a, i) => (
                  <motion.button
                    key={a.label}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.1 }}
                    onClick={a.action}
                    className="w-full flex items-center gap-4 p-4 rounded-xl bg-card border border-border hover:border-primary/30 transition-colors active:scale-[0.98]"
                  >
                    <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                      <a.icon size={22} />
                    </div>
                    <div className="text-left">
                      <p className="font-medium text-foreground">{a.label}</p>
                      <p className="text-xs text-muted-foreground">{a.desc}</p>
                    </div>
                  </motion.button>
                ))}
              </div>

              <div>
                <h3 className="font-heading font-semibold text-foreground mb-3">{t.linkedAccounts}</h3>
                {linkedBanks.map((b) => (
                  <div key={b.account} className="flex items-center justify-between p-4 rounded-xl bg-muted/50 mb-2">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center text-primary-foreground text-xs font-bold">
                        {b.name.slice(0, 2)}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-foreground">{b.name}</p>
                        <p className="text-xs text-muted-foreground">{b.account}</p>
                      </div>
                    </div>
                    <span className="text-sm font-semibold text-foreground">{b.balance}</span>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {/* Transfer to bank */}
          {view === "to-bank" && (
            <motion.div key="to-bank" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className="space-y-4">
              {linkedBanks.length === 0 ? (
                <div className="text-center py-12">
                  <AlertCircle size={40} className="mx-auto text-muted-foreground mb-3" />
                  <p className="font-medium text-foreground">{t.noLinked}</p>
                  <p className="text-sm text-muted-foreground">{t.linkFirst}</p>
                  <button onClick={() => setView("link-bank")} className="mt-4 px-6 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold">
                    {t.linkBank}
                  </button>
                </div>
              ) : (
                <>
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1.5 block">{t.selectLinked}</label>
                    <div className="space-y-2">
                      {linkedBanks.map((b) => (
                        <button
                          key={b.account}
                          onClick={() => setSelectedBank(b.name)}
                          className={`w-full flex items-center gap-3 p-3 rounded-xl border transition-all ${
                            selectedBank === b.name ? "border-primary bg-primary/5" : "border-border bg-card"
                          }`}
                        >
                          <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center text-primary-foreground text-xs font-bold">
                            {b.name.slice(0, 2)}
                          </div>
                          <div className="text-left flex-1">
                            <p className="text-sm font-medium text-foreground">{b.name} {b.account}</p>
                          </div>
                          {selectedBank === b.name && <Check size={18} className="text-primary" />}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1.5 block">{t.amount}</label>
                    <input
                      type="number"
                      placeholder={t.amountPlaceholder}
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      className="w-full px-4 py-3.5 rounded-xl bg-muted border-0 text-foreground text-lg font-bold placeholder:text-muted-foreground/50 focus:ring-2 focus:ring-primary outline-none"
                    />
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {suggestedAmounts.map((a) => (
                      <button key={a} onClick={() => setAmount(a.toString())}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium ${amount === a.toString() ? "gradient-primary text-primary-foreground" : "bg-muted text-foreground"}`}>
                        {a.toLocaleString("fr-FR")} F
                      </button>
                    ))}
                  </div>

                  <div className="p-3 rounded-xl bg-muted/50 space-y-1">
                    <p className="text-xs text-muted-foreground">{t.fees}</p>
                    <p className="text-xs text-muted-foreground">{t.estimatedTime}</p>
                  </div>

                  <button
                    onClick={handleTransferToBank}
                    disabled={!amount || !selectedBank || isProcessing}
                    className="w-full py-4 rounded-xl gradient-primary text-primary-foreground font-semibold disabled:opacity-40 flex items-center justify-center gap-2"
                  >
                    {isProcessing ? <><Loader2 size={16} className="animate-spin" /> {t.processing}</> : <><ArrowUpRight size={18} /> {t.transfer}</>}
                  </button>
                </>
              )}
            </motion.div>
          )}

          {/* Transfer from bank */}
          {view === "from-bank" && (
            <motion.div key="from-bank" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className="space-y-4">
              {linkedBanks.length === 0 ? (
                <div className="text-center py-12">
                  <AlertCircle size={40} className="mx-auto text-muted-foreground mb-3" />
                  <p className="font-medium text-foreground">{t.noLinked}</p>
                  <p className="text-sm text-muted-foreground">{t.linkFirst}</p>
                  <button onClick={() => setView("link-bank")} className="mt-4 px-6 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold">
                    {t.linkBank}
                  </button>
                </div>
              ) : (
                <>
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1.5 block">{t.selectLinked}</label>
                    <div className="space-y-2">
                      {linkedBanks.map((b) => (
                        <button
                          key={b.account}
                          onClick={() => setSelectedBank(b.name)}
                          className={`w-full flex items-center gap-3 p-3 rounded-xl border transition-all ${
                            selectedBank === b.name ? "border-primary bg-primary/5" : "border-border bg-card"
                          }`}
                        >
                          <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center text-primary-foreground text-xs font-bold">
                            {b.name.slice(0, 2)}
                          </div>
                          <div className="text-left flex-1">
                            <p className="text-sm font-medium text-foreground">{b.name} {b.account}</p>
                          </div>
                          {selectedBank === b.name && <Check size={18} className="text-primary" />}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1.5 block">{t.amount}</label>
                    <input
                      type="number"
                      placeholder={t.amountPlaceholder}
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      className="w-full px-4 py-3.5 rounded-xl bg-muted border-0 text-foreground text-lg font-bold placeholder:text-muted-foreground/50 focus:ring-2 focus:ring-primary outline-none"
                    />
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {suggestedAmounts.map((a) => (
                      <button key={a} onClick={() => setAmount(a.toString())}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium ${amount === a.toString() ? "gradient-primary text-primary-foreground" : "bg-muted text-foreground"}`}>
                        {a.toLocaleString("fr-FR")} F
                      </button>
                    ))}
                  </div>

                  <div className="p-3 rounded-xl bg-success/10 border border-success/20">
                    <p className="text-xs text-success font-medium">{t.instant}</p>
                  </div>

                  <button
                    onClick={handleTransferFromBank}
                    disabled={!amount || !selectedBank || isProcessing}
                    className="w-full py-4 rounded-xl gradient-primary text-primary-foreground font-semibold disabled:opacity-40 flex items-center justify-center gap-2"
                  >
                    {isProcessing ? <><Loader2 size={16} className="animate-spin" /> {t.processing}</> : <><ArrowDownLeft size={18} /> {t.feed}</>}
                  </button>
                </>
              )}
            </motion.div>
          )}

          {/* Link bank account */}
          {view === "link-bank" && (
            <motion.div key="link-bank" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className="space-y-4">
              {showLinkSuccess ? (
                <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} className="text-center py-12">
                  <div className="w-16 h-16 rounded-full bg-success/10 flex items-center justify-center mx-auto mb-4">
                    <Check size={32} className="text-success" />
                  </div>
                  <p className="font-bold text-foreground text-lg">{t.successLink}</p>
                </motion.div>
              ) : (
                <>
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1.5 block">{t.selectBank}</label>
                    <select
                      value={selectedBank}
                      onChange={(e) => setSelectedBank(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl bg-muted border-0 text-foreground text-sm focus:ring-2 focus:ring-primary outline-none"
                    >
                      <option value="">{t.selectBank}</option>
                      {senegalBanks.map((b) => (
                        <option key={b.code} value={b.code}>{b.name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1.5 block">{t.accountNumber}</label>
                    <input
                      type="text"
                      placeholder={t.accountPlaceholder}
                      value={accountNumber}
                      onChange={(e) => setAccountNumber(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl bg-muted border-0 text-foreground placeholder:text-muted-foreground/50 focus:ring-2 focus:ring-primary outline-none"
                    />
                  </div>

                  <button
                    onClick={handleLinkBank}
                    disabled={!selectedBank || !accountNumber || isProcessing}
                    className="w-full py-4 rounded-xl gradient-primary text-primary-foreground font-semibold disabled:opacity-40 flex items-center justify-center gap-2"
                  >
                    {isProcessing ? <><Loader2 size={16} className="animate-spin" /> {t.processing}</> : <><Plus size={18} /> {t.link}</>}
                  </button>
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default BankPage;
