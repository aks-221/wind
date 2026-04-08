import { useState, useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import { Users, Copy, Check, Gift, ArrowLeft, Share2, UserPlus, Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useLanguageStore } from "@/stores/languageStore";
import { toast } from "sonner";

type Referral = {
  id: string;
  referred_id: string;
  status: string;
  reward_credited: boolean;
  created_at: string;
};

const ReferralPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { language } = useLanguageStore();
  const [referralCode, setReferralCode] = useState("");
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);

  const t = useMemo(() => language === "fr" ? {
    title: "Parrainage",
    subtitle: "Invitez vos amis et gagnez 1 000 FCFA",
    yourCode: "Votre code parrain",
    share: "Partager le code",
    howItWorks: "Comment ça marche",
    step1: "Partagez votre code avec un ami",
    step2: "Votre ami s'inscrit avec votre code",
    step3: "Après vérification KYC, vous recevez 1 000 FCFA",
    myReferrals: "Mes filleuls",
    noReferrals: "Aucun filleul pour le moment",
    pending: "En attente",
    completed: "Vérifié",
    earned: "Gagné",
    copied: "Code copié !",
  } : {
    title: "Referral",
    subtitle: "Invite friends and earn 1,000 FCFA",
    yourCode: "Your referral code",
    share: "Share code",
    howItWorks: "How it works",
    step1: "Share your code with a friend",
    step2: "Your friend signs up with your code",
    step3: "After KYC verification, you get 1,000 FCFA",
    myReferrals: "My referrals",
    noReferrals: "No referrals yet",
    pending: "Pending",
    completed: "Verified",
    earned: "Earned",
    copied: "Code copied!",
  }, [language]);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const { data: profile } = await supabase
        .from("profiles")
        .select("referral_code")
        .eq("id", user.id)
        .single();
      if (profile?.referral_code) setReferralCode(profile.referral_code);

      const { data: refs } = await supabase
        .from("referrals")
        .select("*")
        .eq("referrer_id", user.id)
        .order("created_at", { ascending: false });
      if (refs) setReferrals(refs as Referral[]);
      setLoading(false);
    };
    load();
  }, [user]);

  const copyCode = () => {
    navigator.clipboard.writeText(referralCode);
    setCopied(true);
    toast.success(t.copied);
    setTimeout(() => setCopied(false), 2000);
  };

  const shareCode = () => {
    if (navigator.share) {
      navigator.share({
        title: "WinD - Parrainage",
        text: language === "fr"
          ? `Rejoins WinD avec mon code ${referralCode} et gagne un bonus !`
          : `Join WinD with my code ${referralCode} and get a bonus!`,
      });
    } else {
      copyCode();
    }
  };

  const completedCount = referrals.filter(r => r.status === "completed").length;
  const totalEarned = completedCount * 1000;

  return (
    <div className="min-h-screen bg-background max-w-md mx-auto pb-8">
      <div className="px-5 pt-6 pb-4 sticky top-0 bg-background/80 backdrop-blur-lg z-40">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate("/")} className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center">
            <ArrowLeft size={18} className="text-foreground" />
          </button>
          <h1 className="text-lg font-heading font-bold text-foreground">{t.title}</h1>
        </div>
      </div>

      <div className="px-5 space-y-6">
        {/* Hero */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="gradient-primary rounded-2xl p-6 text-primary-foreground text-center">
          <Gift size={32} className="mx-auto mb-2" />
          <h2 className="text-xl font-heading font-bold">{t.subtitle}</h2>
          <p className="text-3xl font-bold mt-2">{totalEarned.toLocaleString("fr-FR")} FCFA</p>
          <p className="text-xs opacity-70 mt-1">{t.earned}</p>
        </motion.div>

        {/* Referral code */}
        <div className="bg-card border border-border rounded-2xl p-5 space-y-4">
          <p className="text-sm font-medium text-muted-foreground">{t.yourCode}</p>
          <div className="flex items-center gap-3">
            <div className="flex-1 px-4 py-3 rounded-xl bg-muted text-center">
              <p className="text-xl font-mono font-bold text-foreground tracking-wider">{referralCode || "..."}</p>
            </div>
            <button onClick={copyCode} className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              {copied ? <Check size={20} /> : <Copy size={20} />}
            </button>
          </div>
          <button onClick={shareCode} className="w-full py-3.5 rounded-xl gradient-primary text-primary-foreground font-semibold flex items-center justify-center gap-2">
            <Share2 size={16} /> {t.share}
          </button>
        </div>

        {/* How it works */}
        <div className="space-y-3">
          <h3 className="font-heading font-semibold text-foreground">{t.howItWorks}</h3>
          {[
            { step: "1", text: t.step1, icon: Share2 },
            { step: "2", text: t.step2, icon: UserPlus },
            { step: "3", text: t.step3, icon: Gift },
          ].map((item, i) => (
            <motion.div
              key={item.step}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.1 }}
              className="flex items-center gap-3 p-3 rounded-xl bg-card border border-border"
            >
              <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold text-sm">
                {item.step}
              </div>
              <p className="text-sm text-foreground flex-1">{item.text}</p>
            </motion.div>
          ))}
        </div>

        {/* Referrals list */}
        <div className="space-y-3">
          <h3 className="font-heading font-semibold text-foreground">{t.myReferrals} ({referrals.length})</h3>
          {loading ? (
            <div className="p-6 text-center"><Loader2 size={20} className="animate-spin mx-auto text-muted-foreground" /></div>
          ) : referrals.length === 0 ? (
            <div className="p-8 rounded-xl bg-muted/50 border border-border text-center">
              <Users size={24} className="mx-auto text-muted-foreground mb-2" />
              <p className="text-sm text-muted-foreground">{t.noReferrals}</p>
            </div>
          ) : (
            referrals.map((ref) => (
              <div key={ref.id} className="flex items-center gap-3 p-3 rounded-xl bg-card border border-border">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${ref.status === "completed" ? "bg-success/10 text-success" : "bg-muted text-muted-foreground"}`}>
                  <UserPlus size={16} />
                </div>
                <div className="flex-1">
                  <p className="text-sm text-foreground">Filleul</p>
                  <p className="text-xs text-muted-foreground">{new Date(ref.created_at).toLocaleDateString("fr-FR")}</p>
                </div>
                <span className={`text-xs font-medium px-2 py-1 rounded-full ${ref.status === "completed" ? "bg-success/10 text-success" : "bg-muted text-muted-foreground"}`}>
                  {ref.status === "completed" ? t.completed : t.pending}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default ReferralPage;
