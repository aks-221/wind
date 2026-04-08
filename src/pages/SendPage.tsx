import { useState, useMemo, useEffect } from "react";
import { motion } from "framer-motion";
import { Send, Phone, Users } from "lucide-react";
import ServicePageLayout from "@/components/ServicePageLayout";
import { useAuth } from "@/hooks/useAuth";
import { useLanguageStore } from "@/stores/languageStore";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { notifyTransaction } from "@/stores/notificationStore";

const SendPage = () => {
  const { user } = useAuth();
  const { language } = useLanguageStore();
  const [amount, setAmount] = useState("");
  const [recipient, setRecipient] = useState("");
  const [step, setStep] = useState<"form" | "confirm" | "success">("form");
  const [loading, setLoading] = useState(false);
  const [recipientName, setRecipientName] = useState("");
  const [recentContacts, setRecentContacts] = useState<{phone: string; name: string}[]>([]);
  const [suggestions, setSuggestions] = useState<{phone: string; name: string}[]>([]);

  // Load recent contacts from transactions
  useEffect(() => {
    if (!user) return;
    supabase.from("transactions")
      .select("recipient, description")
      .eq("user_id", user.id)
      .eq("type", "sent")
      .not("recipient", "is", null)
      .order("created_at", { ascending: false })
      .limit(20)
      .then(({ data }) => {
        if (!data) return;
        const seen = new Set<string>();
        const contacts: {phone: string; name: string}[] = [];
        data.forEach(tx => {
          if (tx.recipient && !seen.has(tx.recipient)) {
            seen.add(tx.recipient);
            const name = tx.description?.replace(/^Envoi à /, "").replace(/^Send to /, "") || tx.recipient;
            contacts.push({ phone: tx.recipient, name });
          }
        });
        setRecentContacts(contacts.slice(0, 5));
      });
  }, [user]);

  // Filter suggestions based on input
  useEffect(() => {
    if (!recipient || recipient.length < 2) { setSuggestions([]); return; }
    const q = recipient.toLowerCase();
    setSuggestions(recentContacts.filter(c => c.phone.includes(q) || c.name.toLowerCase().includes(q)));
  }, [recipient, recentContacts]);

  const t = useMemo(() => language === "fr" ? {
    title: "Envoyer",
    recipientLabel: "Numéro du destinataire",
    amountLabel: "Montant (FCFA)",
    continue: "Continuer",
    sendTo: "Envoyer à",
    fees: "Frais: 0 FCFA",
    cancel: "Annuler",
    confirm: "Confirmer",
    sending: "Envoi...",
    successTitle: "Transfert réussi !",
    sentTo: "envoyés à",
    newTransfer: "Nouveau transfert",
  } : {
    title: "Send",
    recipientLabel: "Recipient number",
    amountLabel: "Amount (FCFA)",
    continue: "Continue",
    sendTo: "Send to",
    fees: "Fees: 0 FCFA",
    cancel: "Cancel",
    confirm: "Confirm",
    sending: "Sending...",
    successTitle: "Transfer successful!",
    sentTo: "sent to",
    newTransfer: "New transfer",
  }, [language]);

  const handleContinue = () => {
    if (amount && recipient) setStep("confirm");
  };

  const handleSend = async () => {
    if (!user) return;
    setLoading(true);
    const { data, error } = await supabase.rpc("transfer_money", {
      p_sender_id: user.id,
      p_recipient_phone: recipient.trim(),
      p_amount: Number(amount),
    });

    setLoading(false);

    if (error) {
      toast.error(error.message);
      return;
    }

    const result = data as any;
    if (!result?.success) {
      toast.error(result?.error || (language === "fr" ? "Erreur lors du transfert" : "Transfer error"));
      return;
    }

    setRecipientName(result.recipient_name || recipient);
    notifyTransaction("sent", Number(amount), result.recipient_name || recipient);
    setStep("success");
  };

  const reset = () => {
    setStep("form");
    setAmount("");
    setRecipient("");
    setRecipientName("");
  };

  return (
    <ServicePageLayout title={t.title} icon={Send} iconColor="bg-primary/10 text-primary">
      {step === "form" && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-5">
          {/* Recent Contacts - Wave Style horizontal scroll */}
          {recentContacts.length > 0 && !recipient && (
            <div>
              <p className="text-xs font-semibold text-foreground mb-3 flex items-center gap-1.5">
                <Users size={13} /> {language === "fr" ? "Contacts récents" : "Recent contacts"}
              </p>
              <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
                {recentContacts.map(c => (
                  <motion.button
                    key={c.phone}
                    whileTap={{ scale: 0.92 }}
                    onClick={() => setRecipient(c.phone)}
                    className="flex-shrink-0 flex flex-col items-center gap-2 min-w-[68px]"
                  >
                    <div className="w-14 h-14 rounded-full bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center text-primary-foreground text-lg font-bold shadow-md">
                      {c.name[0]?.toUpperCase()}
                    </div>
                    <span className="text-[10px] text-foreground font-medium truncate w-full text-center">{c.name.split(" ")[0]}</span>
                  </motion.button>
                ))}
              </div>
            </div>
          )}

          {/* Recipient Input */}
          <div>
            <label className="text-xs font-semibold text-foreground mb-2 block">{t.recipientLabel}</label>
            <div className="relative">
              <Phone size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                type="tel"
                placeholder="+221 7X XXX XXXX"
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
                className="w-full pl-11 pr-4 py-4 rounded-2xl bg-muted border-0 text-foreground text-base placeholder:text-muted-foreground/40 focus:ring-2 focus:ring-primary outline-none"
              />
            </div>
            {suggestions.length > 0 && (
              <div className="mt-2 rounded-2xl bg-card border border-border overflow-hidden shadow-lg">
                {suggestions.map(s => (
                  <button
                    key={s.phone}
                    onClick={() => { setRecipient(s.phone); setSuggestions([]); }}
                    className="w-full flex items-center gap-3 p-3.5 hover:bg-muted/50 text-left border-b border-border/50 last:border-0"
                  >
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center text-primary-foreground text-sm font-bold">
                      {s.name[0]?.toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">{s.name}</p>
                      <p className="text-[10px] text-muted-foreground">{s.phone}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Amount Input - Wave-style large centered */}
          <div>
            <label className="text-xs font-semibold text-foreground mb-2 block">{t.amountLabel}</label>
            <div className="relative">
              <input
                type="number"
                placeholder="0"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-4 py-5 rounded-2xl bg-muted border-0 text-3xl font-heading font-bold text-foreground text-center placeholder:text-muted-foreground/20 focus:ring-2 focus:ring-primary outline-none"
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted-foreground">FCFA</span>
            </div>
            {amount && (
              <p className="text-center text-xs text-muted-foreground mt-2">
                {t.fees}
              </p>
            )}
          </div>

          {/* Quick Amount Buttons */}
          <div className="grid grid-cols-4 gap-2">
            {[1000, 2000, 5000, 10000].map(a => (
              <button key={a} onClick={() => setAmount(String(a))}
                className={`py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                  amount === String(a) ? "bg-primary text-primary-foreground" : "bg-muted text-foreground hover:bg-muted/80"
                }`}>
                {a.toLocaleString()}
              </button>
            ))}
          </div>

          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={handleContinue}
            disabled={!amount || !recipient}
            className="w-full py-4 rounded-2xl gradient-primary text-primary-foreground font-bold text-base disabled:opacity-40 transition-opacity shadow-lg shadow-primary/20"
          >
            {t.continue}
          </motion.button>
        </motion.div>
      )}

      {step === "confirm" && (
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="space-y-6 text-center pt-8">
          <div className="w-20 h-20 rounded-full gradient-primary mx-auto flex items-center justify-center">
            <Send size={32} className="text-primary-foreground" />
          </div>
          <div>
            <p className="text-muted-foreground text-sm">{t.sendTo}</p>
            <p className="text-foreground font-semibold">{recipient}</p>
          </div>
          <p className="text-3xl font-heading font-bold text-foreground">{Number(amount).toLocaleString()} FCFA</p>
          <p className="text-xs text-muted-foreground">{t.fees}</p>
          <div className="flex gap-3">
            <button onClick={() => setStep("form")} className="flex-1 py-3.5 rounded-xl bg-muted text-foreground font-medium">
              {t.cancel}
            </button>
            <button onClick={handleSend} disabled={loading} className="flex-1 py-3.5 rounded-xl gradient-primary text-primary-foreground font-semibold disabled:opacity-60">
              {loading ? t.sending : t.confirm}
            </button>
          </div>
        </motion.div>
      )}

      {step === "success" && (
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="text-center pt-12 space-y-4">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", damping: 10 }}
            className="w-24 h-24 rounded-full bg-success/10 mx-auto flex items-center justify-center"
          >
            <div className="w-16 h-16 rounded-full bg-success flex items-center justify-center text-success-foreground text-3xl">✓</div>
          </motion.div>
          <h2 className="text-xl font-heading font-bold text-foreground">{t.successTitle}</h2>
          <p className="text-muted-foreground">{Number(amount).toLocaleString()} FCFA {t.sentTo} {recipientName || recipient}</p>
          <button onClick={reset} className="w-full py-3.5 rounded-xl gradient-primary text-primary-foreground font-semibold mt-8">
            {t.newTransfer}
          </button>
        </motion.div>
      )}
    </ServicePageLayout>
  );
};

export default SendPage;
