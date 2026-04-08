import { useState, useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import { Gift, Star, Ticket, TrendingUp, Share2, Copy, Check, ArrowRight, Loader2 } from "lucide-react";
import ServicePageLayout from "@/components/ServicePageLayout";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useLanguageStore } from "@/stores/languageStore";
import { toast } from "sonner";

const RewardsPage = () => {
  const { user } = useAuth();
  const { language } = useLanguageStore();
  const [senBalance, setSenBalance] = useState(0);
  const [convertAmount, setConvertAmount] = useState("");
  const [promoCode, setPromoCode] = useState("");
  const [copied, setCopied] = useState(false);
  const [isConverting, setIsConverting] = useState(false);
  const [showConvertModal, setShowConvertModal] = useState(false);

  const referralCode = user?.id?.slice(0, 8).toUpperCase() || "XXXXXXXX";
  const referralLink = `https://wind.app/ref/${referralCode}`;

  const text = useMemo(() => language === "fr" ? {
    yourSEN: "Vos SEN",
    equivalent: "FCFA",
    earnRate: "1 SEN = 1 FCFA • Gagnez 1 SEN / 100 FCFA dépensés",
    convert: "Convertir mes SEN",
    offers: "Offres disponibles",
    referral: "Bonus parrainage",
    referralDesc: "Invitez un ami, gagnez 1,000 FCFA",
    cashback: "Cashback 5%",
    cashbackDesc: "Sur vos paiements marchands",
    promo: "Code promo",
    promoDesc: "WIND2026 - 500 FCFA offerts",
    promoInput: "Entrez votre code",
    apply: "Appliquer",
    myReferral: "Mon lien de parrainage",
    copyLink: "Copier le lien",
    copied: "Copié !",
    share: "Partager",
    convertTitle: "Convertir SEN en FCFA",
    convertDesc: "Convertissez n'importe quel montant de SEN",
    amountToConvert: "Montant à convertir",
    youWillReceive: "Vous recevrez",
    confirm: "Confirmer la conversion",
    cancel: "Annuler",
    success: "Conversion réussie !",
    notEnough: "Solde SEN insuffisant",
    minRequired: "Minimum 1 SEN requis",
    converting: "Conversion en cours...",
    available: "SEN disponibles",
    convertAll: "Tout convertir",
  } : {
    yourSEN: "Your SEN",
    equivalent: "FCFA",
    earnRate: "1 SEN = 1 FCFA • Earn 1 SEN / 100 FCFA spent",
    convert: "Convert my SEN",
    offers: "Available offers",
    referral: "Referral bonus",
    referralDesc: "Invite a friend, earn 1,000 FCFA",
    cashback: "5% Cashback",
    cashbackDesc: "On merchant payments",
    promo: "Promo code",
    promoDesc: "WIND2026 - 500 FCFA free",
    promoInput: "Enter your code",
    apply: "Apply",
    myReferral: "My referral link",
    copyLink: "Copy link",
    copied: "Copied!",
    share: "Share",
    convertTitle: "Convert SEN to FCFA",
    convertDesc: "Convert any amount of SEN",
    amountToConvert: "Amount to convert",
    youWillReceive: "You will receive",
    confirm: "Confirm conversion",
    cancel: "Cancel",
    success: "Conversion successful!",
    notEnough: "Insufficient SEN balance",
    minRequired: "Minimum 1 SEN required",
    converting: "Converting...",
    available: "SEN available",
    convertAll: "Convert all",
  }, [language]);

  const rewards = [
    { title: text.referral, desc: text.referralDesc, points: "+1,000", icon: Star, active: true },
    { title: text.cashback, desc: text.cashbackDesc, points: "5%", icon: TrendingUp, active: true },
    { title: text.promo, desc: text.promoDesc, points: "500", icon: Ticket, active: false },
  ];

  useEffect(() => {
    if (!user) return;
    supabase.from("rewards").select("sen_balance, total_earned, total_redeemed").eq("user_id", user.id).single()
      .then(({ data }) => { if (data) setSenBalance(Number(data.sen_balance)); });
  }, [user]);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(referralLink);
    setCopied(true);
    toast.success(text.copied);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = async () => {
    if (navigator.share) {
      await navigator.share({ title: "WinD", text: language === "fr" ? "Rejoignez WinD avec mon lien !" : "Join WinD with my link!", url: referralLink });
    } else { handleCopyLink(); }
  };

  const handleApplyPromo = () => {
    if (!promoCode.trim()) return;
    toast.success(language === "fr" ? "Code promo appliqué !" : "Promo code applied!");
    setPromoCode("");
  };

  const handleConvert = async () => {
    const amount = parseInt(convertAmount);
    if (!amount || amount < 1) { toast.error(text.minRequired); return; }
    if (amount > senBalance) { toast.error(text.notEnough); return; }

    setIsConverting(true);
    try {
      const { data, error } = await supabase.rpc("convert_sen_to_fcfa", { p_user_id: user!.id, p_sen_amount: amount });
      if (error) throw error;
      const result = data as any;
      if (result?.success) {
        setSenBalance(prev => prev - amount);
        toast.success(`${text.success} +${amount.toLocaleString()} FCFA`);
        setShowConvertModal(false);
        setConvertAmount("");
      } else { toast.error(result?.error || "Erreur"); }
    } catch (err: any) {
      toast.error(err.message || "Erreur de conversion");
    } finally { setIsConverting(false); }
  };

  const quickAmounts = [10, 50, 100, 500];

  return (
    <ServicePageLayout title={language === "fr" ? "Récompenses" : "Rewards"} icon={Gift} iconColor="bg-secondary/20 text-gold-dark">
      <div className="space-y-6">
        {/* SEN Balance */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="gradient-gold rounded-2xl p-6 text-center">
          <p className="text-sm text-secondary-foreground/80">{text.yourSEN}</p>
          <h2 className="text-4xl font-heading font-bold text-secondary-foreground">{senBalance.toLocaleString()} <span className="text-lg">SEN</span></h2>
          <p className="text-xs text-secondary-foreground/60 mt-1">= {senBalance.toLocaleString()} {text.equivalent}</p>
          <p className="text-[10px] text-secondary-foreground/40 mt-1">{text.earnRate}</p>
          <button
            onClick={() => setShowConvertModal(true)}
            disabled={senBalance < 1}
            className="mt-4 px-6 py-2.5 rounded-xl bg-card text-foreground text-sm font-semibold disabled:opacity-40"
          >
            {text.convert}
          </button>
        </motion.div>

        {/* Referral Link */}
        <div className="rounded-2xl bg-card border border-border p-4 space-y-3">
          <h3 className="font-heading font-semibold text-foreground">{text.myReferral}</h3>
          <div className="flex items-center gap-2 bg-muted rounded-xl p-3">
            <p className="flex-1 text-xs text-muted-foreground truncate">{referralLink}</p>
            <button onClick={handleCopyLink} className="w-9 h-9 rounded-lg bg-card flex items-center justify-center text-foreground">
              {copied ? <Check size={14} /> : <Copy size={14} />}
            </button>
            <button onClick={handleShare} className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center text-primary-foreground">
              <Share2 size={14} />
            </button>
          </div>
        </div>

        {/* Offers */}
        <div>
          <h3 className="font-heading font-semibold text-foreground mb-3">{text.offers}</h3>
          <div className="space-y-3">
            {rewards.map((r, i) => (
              <motion.div key={r.title} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.1 }} className="flex items-center gap-4 p-4 rounded-xl bg-card border border-border">
                <div className="w-12 h-12 rounded-xl bg-secondary/20 flex items-center justify-center text-gold-dark">
                  <r.icon size={22} />
                </div>
                <div className="flex-1">
                  <p className="font-medium text-foreground">{r.title}</p>
                  <p className="text-xs text-muted-foreground">{r.desc}</p>
                </div>
                <span className="text-sm font-bold text-gold-dark">{r.points}</span>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Promo Code */}
        <div>
          <label className="text-sm font-medium text-muted-foreground mb-2 block">{text.promo}</label>
          <div className="flex gap-2">
            <input type="text" value={promoCode} onChange={(e) => setPromoCode(e.target.value)} placeholder={text.promoInput}
              className="flex-1 px-4 py-3 rounded-xl bg-muted border-0 text-foreground placeholder:text-muted-foreground/50 focus:ring-2 focus:ring-primary outline-none" />
            <button onClick={handleApplyPromo} className="px-6 py-3 rounded-xl gradient-primary text-primary-foreground font-semibold text-sm">
              {text.apply}
            </button>
          </div>
        </div>
      </div>

      {/* Convert Modal */}
      {showConvertModal && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => !isConverting && setShowConvertModal(false)}>
          <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-card rounded-2xl p-6 w-full max-w-sm border border-border shadow-xl">
            <h3 className="text-lg font-bold text-foreground text-center mb-2">{text.convertTitle}</h3>
            <p className="text-xs text-muted-foreground text-center mb-1">{text.convertDesc}</p>
            <p className="text-xs text-primary font-semibold text-center mb-5">
              {senBalance.toLocaleString()} {text.available}
            </p>

            <div className="space-y-4">
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">{text.amountToConvert}</label>
                <input type="number" value={convertAmount} onChange={(e) => setConvertAmount(e.target.value)}
                  placeholder={`Max: ${senBalance.toLocaleString()} SEN`}
                  className="w-full px-4 py-3 rounded-xl bg-muted border-0 text-foreground placeholder:text-muted-foreground/50 focus:ring-2 focus:ring-primary outline-none" />
              </div>

              {/* Quick amount buttons */}
              <div className="flex gap-2">
                {quickAmounts.filter(a => a <= senBalance).map(amt => (
                  <button key={amt} onClick={() => setConvertAmount(String(amt))}
                    className="flex-1 py-2 rounded-lg bg-muted text-xs font-medium text-foreground hover:bg-primary/10 transition-colors">
                    {amt}
                  </button>
                ))}
                <button onClick={() => setConvertAmount(String(senBalance))}
                  className="flex-1 py-2 rounded-lg bg-primary/10 text-xs font-semibold text-primary hover:bg-primary/20 transition-colors">
                  {text.convertAll}
                </button>
              </div>

              {convertAmount && parseInt(convertAmount) >= 1 && (
                <motion.div initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }}
                  className="p-4 rounded-xl bg-success/10 border border-success/20">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">{text.youWillReceive}</span>
                    <div className="flex items-center gap-2">
                      <ArrowRight size={14} className="text-success" />
                      <span className="text-lg font-bold text-success">
                        {parseInt(convertAmount).toLocaleString()} FCFA
                      </span>
                    </div>
                  </div>
                </motion.div>
              )}

              <div className="flex gap-3 pt-2">
                <button onClick={() => setShowConvertModal(false)} disabled={isConverting}
                  className="flex-1 py-3 rounded-xl bg-muted text-foreground font-medium disabled:opacity-40">
                  {text.cancel}
                </button>
                <button onClick={handleConvert}
                  disabled={isConverting || !convertAmount || parseInt(convertAmount) < 1 || parseInt(convertAmount) > senBalance}
                  className="flex-1 py-3 rounded-xl gradient-primary text-primary-foreground font-semibold disabled:opacity-40 flex items-center justify-center gap-2">
                  {isConverting ? (<><Loader2 size={16} className="animate-spin" />{text.converting}</>) : text.confirm}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </ServicePageLayout>
  );
};

export default RewardsPage;
