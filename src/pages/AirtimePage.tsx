import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { Phone, Wifi, Tv, CheckCircle, ArrowLeft } from "lucide-react";
import ServicePageLayout from "@/components/ServicePageLayout";
import { useLanguageStore } from "@/stores/languageStore";
import { toast } from "sonner";

type TabType = "airtime" | "internet" | "tv";

const operators = [
  { name: "Orange", color: "bg-orange-500" },
  { name: "Free", color: "bg-blue-500" },
  { name: "Expresso", color: "bg-green-500" },
];

const suggestedAmounts = [500, 1000, 2000, 5000, 10000, 25000];

const internetPacks = [
  { name: "1 Go / 24h", price: 200, validity: "24h" },
  { name: "2 Go / 3 jours", price: 500, validity: "3 jours" },
  { name: "5 Go / 7 jours", price: 1000, validity: "7 jours" },
  { name: "10 Go / 30 jours", price: 3000, validity: "30 jours" },
  { name: "25 Go / 30 jours", price: 5000, validity: "30 jours" },
  { name: "Illimité / 30 jours", price: 15000, validity: "30 jours" },
];

const tvPacks = [
  { name: "Canal+ Access", price: 5000, channels: "50+ chaînes" },
  { name: "Canal+ Évasion", price: 10000, channels: "100+ chaînes" },
  { name: "Canal+ Tout", price: 25000, channels: "200+ chaînes" },
  { name: "Startimes Basic", price: 2500, channels: "30+ chaînes" },
  { name: "Startimes Smart", price: 5500, channels: "70+ chaînes" },
];

const AirtimePage = () => {
  const { language } = useLanguageStore();
  const [tab, setTab] = useState<TabType>("airtime");
  const [selectedOp, setSelectedOp] = useState(0);
  const [phone, setPhone] = useState("");
  const [amount, setAmount] = useState<number | null>(null);
  const [customAmount, setCustomAmount] = useState("");
  const [selectedPack, setSelectedPack] = useState<number | null>(null);
  const [purchased, setPurchased] = useState(false);

  const text = useMemo(() => language === "fr" ? {
    title: "Airtime",
    operator: "Opérateur",
    number: "Numéro",
    amount: "Montant",
    customAmount: "Montant libre",
    enterAmount: "Entrez votre montant",
    recharge: "Recharger",
    internet: "Internet",
    tv: "TV",
    airtime: "Crédit",
    validity: "Validité",
    channels: "Chaînes",
    buy: "Acheter",
    success: "Achat réussi !",
    selectPack: "Sélectionnez un forfait",
  } : {
    title: "Airtime",
    operator: "Operator",
    number: "Number",
    amount: "Amount",
    customAmount: "Custom amount",
    enterAmount: "Enter your amount",
    recharge: "Recharge",
    internet: "Internet",
    tv: "TV",
    airtime: "Airtime",
    validity: "Validity",
    channels: "Channels",
    buy: "Buy",
    success: "Purchase successful!",
    selectPack: "Select a package",
  }, [language]);

  const handleBuy = () => {
    const finalAmount = customAmount ? parseInt(customAmount) : amount;
    if (phone && finalAmount) {
      setPurchased(true);
      toast.success(`${text.success} ${finalAmount.toLocaleString()} FCFA`);
      setTimeout(() => setPurchased(false), 3000);
    }
  };

  const handleBuyPack = () => {
    if (phone && selectedPack !== null) {
      const pack = tab === "internet" ? internetPacks[selectedPack] : tvPacks[selectedPack];
      setPurchased(true);
      toast.success(`${text.success} ${pack.name}`);
      setTimeout(() => {
        setPurchased(false);
        setSelectedPack(null);
      }, 3000);
    }
  };

  return (
    <ServicePageLayout title={text.title} icon={Phone} iconColor="bg-green-500/10 text-green-500">
      <div className="space-y-6">
        {/* Tab Selector */}
        <div className="flex bg-muted rounded-xl p-1">
          {[
            { key: "airtime" as TabType, label: text.airtime, icon: Phone },
            { key: "internet" as TabType, label: text.internet, icon: Wifi },
            { key: "tv" as TabType, label: text.tv, icon: Tv },
          ].map((t) => (
            <button
              key={t.key}
              onClick={() => { setTab(t.key); setSelectedPack(null); }}
              className={`flex-1 py-2.5 px-2 rounded-lg text-xs font-medium transition-all flex items-center justify-center gap-1.5 ${
                tab === t.key ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
              }`}
            >
              <t.icon size={14} />
              {t.label}
            </button>
          ))}
        </div>

        {/* Operator Selection */}
        <div>
          <label className="text-sm font-medium text-muted-foreground mb-3 block">{text.operator}</label>
          <div className="flex gap-3">
            {operators.map((op, i) => (
              <button
                key={op.name}
                onClick={() => setSelectedOp(i)}
                className={`flex-1 py-3 rounded-xl font-medium text-sm transition-all ${
                  selectedOp === i
                    ? `${op.color} text-white shadow-lg`
                    : "bg-muted text-muted-foreground"
                }`}
              >
                {op.name}
              </button>
            ))}
          </div>
        </div>

        {/* Phone Number */}
        <div>
          <label className="text-sm font-medium text-muted-foreground mb-2 block">{text.number}</label>
          <input
            type="tel"
            placeholder="+221 7X XXX XXXX"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full px-4 py-3.5 rounded-xl bg-muted border-0 text-foreground placeholder:text-muted-foreground/50 focus:ring-2 focus:ring-primary outline-none"
          />
        </div>

        {/* AIRTIME Tab */}
        {tab === "airtime" && (
          <>
            <div>
              <label className="text-sm font-medium text-muted-foreground mb-3 block">{text.amount}</label>
              <div className="grid grid-cols-3 gap-2">
                {suggestedAmounts.map((a) => (
                  <button
                    key={a}
                    onClick={() => { setAmount(a); setCustomAmount(""); }}
                    className={`py-3 rounded-xl text-sm font-semibold transition-all ${
                      amount === a && !customAmount
                        ? "gradient-primary text-primary-foreground shadow-md"
                        : "bg-muted text-foreground hover:bg-muted/70"
                    }`}
                  >
                    {a.toLocaleString()}
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Amount Input */}
            <div>
              <label className="text-sm font-medium text-muted-foreground mb-2 block">{text.customAmount}</label>
              <input
                type="number"
                placeholder={text.enterAmount}
                value={customAmount}
                onChange={(e) => { setCustomAmount(e.target.value); setAmount(null); }}
                className="w-full px-4 py-3.5 rounded-xl bg-muted border-0 text-foreground placeholder:text-muted-foreground/50 focus:ring-2 focus:ring-primary outline-none"
              />
            </div>

            {purchased && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-4 rounded-xl bg-green-500/10 text-green-500 text-center font-medium flex items-center justify-center gap-2"
              >
                <CheckCircle size={18} />
                {text.success}
              </motion.div>
            )}

            <button
              onClick={handleBuy}
              disabled={!phone || (!amount && !customAmount)}
              className="w-full py-4 rounded-xl gradient-primary text-primary-foreground font-semibold disabled:opacity-40 transition-opacity"
            >
              {text.recharge} {(customAmount || amount) && `${(parseInt(customAmount) || amount)?.toLocaleString()} F`}
            </button>
          </>
        )}

        {/* INTERNET Tab */}
        {tab === "internet" && (
          <>
            <div>
              <label className="text-sm font-medium text-muted-foreground mb-3 block">{text.selectPack}</label>
              <div className="space-y-2">
                {internetPacks.map((pack, i) => (
                  <motion.button
                    key={pack.name}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                    onClick={() => setSelectedPack(i)}
                    className={`w-full flex items-center justify-between p-4 rounded-xl border transition-all ${
                      selectedPack === i ? "border-primary bg-accent/50" : "border-border bg-card"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center">
                        <Wifi size={18} className="text-blue-500" />
                      </div>
                      <div className="text-left">
                        <p className="text-sm font-medium text-foreground">{pack.name}</p>
                        <p className="text-xs text-muted-foreground">{text.validity}: {pack.validity}</p>
                      </div>
                    </div>
                    <span className="text-sm font-bold text-foreground">{pack.price.toLocaleString()} F</span>
                  </motion.button>
                ))}
              </div>
            </div>

            <button
              onClick={handleBuyPack}
              disabled={!phone || selectedPack === null}
              className="w-full py-4 rounded-xl gradient-primary text-primary-foreground font-semibold disabled:opacity-40"
            >
              {text.buy} {selectedPack !== null && `${internetPacks[selectedPack].price.toLocaleString()} F`}
            </button>
          </>
        )}

        {/* TV Tab */}
        {tab === "tv" && (
          <>
            <div>
              <label className="text-sm font-medium text-muted-foreground mb-3 block">{text.selectPack}</label>
              <div className="space-y-2">
                {tvPacks.map((pack, i) => (
                  <motion.button
                    key={pack.name}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                    onClick={() => setSelectedPack(i)}
                    className={`w-full flex items-center justify-between p-4 rounded-xl border transition-all ${
                      selectedPack === i ? "border-primary bg-accent/50" : "border-border bg-card"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center">
                        <Tv size={18} className="text-purple-500" />
                      </div>
                      <div className="text-left">
                        <p className="text-sm font-medium text-foreground">{pack.name}</p>
                        <p className="text-xs text-muted-foreground">{pack.channels}</p>
                      </div>
                    </div>
                    <span className="text-sm font-bold text-foreground">{pack.price.toLocaleString()} F</span>
                  </motion.button>
                ))}
              </div>
            </div>

            <button
              onClick={handleBuyPack}
              disabled={!phone || selectedPack === null}
              className="w-full py-4 rounded-xl gradient-primary text-primary-foreground font-semibold disabled:opacity-40"
            >
              {text.buy} {selectedPack !== null && `${tvPacks[selectedPack].price.toLocaleString()} F`}
            </button>
          </>
        )}
      </div>
    </ServicePageLayout>
  );
};

export default AirtimePage;
