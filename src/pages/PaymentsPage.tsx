import { useState, useMemo, useRef } from "react";
import { motion } from "framer-motion";
import { CreditCard, QrCode, Store, FileText, Zap, Droplets, CheckCircle, ImagePlus, Loader2, X, Search, Star, UtensilsCrossed, ShoppingBag, MapPin, Heart } from "lucide-react";
import { useNavigate } from "react-router-dom";
import ServicePageLayout from "@/components/ServicePageLayout";
import { useLanguageStore } from "@/stores/languageStore";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { notifyPayment } from "@/stores/notificationStore";

type PaymentCategory = "main" | "senelec" | "sde" | "ocr" | "merchant" | "businesses";

const registeredBusinesses = [
  { name: "Auchan Sénégal", type: "Supermarché", code: "AUCH001", emoji: "🛒", color: "from-red-500 to-red-600" },
  { name: "Casino Supermarché", type: "Supermarché", code: "CASI001", emoji: "🛒", color: "from-green-500 to-green-600" },
  { name: "Exclusive Supermarché", type: "Supermarché", code: "EXCL001", emoji: "🛒", color: "from-orange-500 to-orange-600" },
  { name: "City Dia", type: "Supermarché", code: "CITY001", emoji: "🛒", color: "from-blue-500 to-blue-600" },
  { name: "Chez Fatou Restaurant", type: "Restaurant", code: "FATOU01", emoji: "🍽️", color: "from-amber-500 to-amber-600" },
  { name: "Le Lagon Restaurant", type: "Restaurant", code: "LAGO01", emoji: "🍽️", color: "from-cyan-500 to-cyan-600" },
  { name: "Pharmacie Guigon", type: "Pharmacie", code: "PHGU01", emoji: "💊", color: "from-emerald-500 to-emerald-600" },
  { name: "Pharmacie Nationale", type: "Pharmacie", code: "PHNA01", emoji: "💊", color: "from-teal-500 to-teal-600" },
  { name: "Clinique de la Madeleine", type: "Hôpital", code: "CLMA01", emoji: "🏥", color: "from-rose-500 to-rose-600" },
  { name: "Hôpital Principal", type: "Hôpital", code: "HOPR01", emoji: "🏥", color: "from-pink-500 to-pink-600" },
  { name: "Canal+ Sénégal", type: "TV / Médias", code: "CANA01", emoji: "📺", color: "from-slate-600 to-slate-700" },
  { name: "Orange Sénégal", type: "Télécom", code: "ORAN01", emoji: "📡", color: "from-orange-500 to-orange-600" },
  { name: "Free Sénégal", type: "Télécom", code: "FREE01", emoji: "📡", color: "from-red-500 to-red-600" },
  { name: "Expresso", type: "Télécom", code: "EXPR01", emoji: "📡", color: "from-blue-600 to-blue-700" },
  { name: "Total Energies", type: "Carburant", code: "TOTC01", emoji: "⛽", color: "from-red-600 to-red-700" },
  { name: "SENELEC", type: "Électricité", code: "SENE01", emoji: "⚡", color: "from-yellow-500 to-amber-500" },
  { name: "SEN'EAU", type: "Eau", code: "SEAU01", emoji: "💧", color: "from-sky-500 to-blue-500" },
  { name: "Dakar Dem Dikk", type: "Transport", code: "DDD01", emoji: "🚌", color: "from-indigo-500 to-indigo-600" },
  { name: "Wari", type: "Transfert", code: "WARI01", emoji: "💸", color: "from-green-600 to-green-700" },
  { name: "Patisen", type: "Industrie", code: "PATI01", emoji: "🏭", color: "from-gray-500 to-gray-600" },
];

const PaymentsPage = () => {
  const navigate = useNavigate();
  const { language } = useLanguageStore();
  const [category, setCategory] = useState<PaymentCategory>("main");
  const [merchantCode, setMerchantCode] = useState("");
  const [billNumber, setBillNumber] = useState("");
  const [amount, setAmount] = useState("");
  const [selectedProvider, setSelectedProvider] = useState<string | null>(null);
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [isProcessingOCR, setIsProcessingOCR] = useState(false);
  const [ocrResult, setOcrResult] = useState<{ iban?: string; rib?: string; name?: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [favorites, setFavorites] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem("wind_payment_favorites") || "[]"); } catch { return []; }
  });

  const text = useMemo(() => language === "fr" ? {
    title: "Paiements",
    payByQR: "Payer par QR",
    scanMerchant: "Scannez le code du marchand",
    merchant: "Marchand",
    enterCode: "Entrez le code marchand",
    bills: "Factures",
    utilities: "Eau, électricité, internet",
    recentPayments: "Paiements récents",
    senelec: "SENELEC",
    sde: "SDE (Eau)",
    billNumber: "Numéro de compteur / référence",
    amount: "Montant à payer",
    pay: "Payer",
    back: "Retour",
    enterBillNumber: "Entrez votre numéro de compteur",
    enterAmount: "Montant en FCFA",
    paymentOptions: "Options de paiement",
    prepaid: "Prépayé (WOYOFAL)",
    postpaid: "Postpayé",
    domestic: "Usage domestique",
    commercial: "Usage commercial",
    success: "Paiement effectué avec succès!",
    uploadImage: "Joindre une image",
    uploadDesc: "Scanner les coordonnées bancaires",
    processing: "Analyse en cours...",
    ocrTitle: "Coordonnées bancaires",
    ocrDesc: "Uploadez une image de RIB ou coordonnées bancaires",
    selectImage: "Sélectionner une image",
    detectedInfo: "Informations détectées",
    iban: "IBAN",
    rib: "RIB",
    beneficiary: "Bénéficiaire",
    confirmAndPay: "Confirmer et payer",
    clear: "Effacer",
  } : {
    title: "Payments",
    payByQR: "Pay by QR",
    scanMerchant: "Scan merchant code",
    merchant: "Merchant",
    enterCode: "Enter merchant code",
    bills: "Bills",
    utilities: "Water, electricity, internet",
    recentPayments: "Recent payments",
    senelec: "SENELEC",
    sde: "SDE (Water)",
    billNumber: "Meter number / reference",
    amount: "Amount to pay",
    pay: "Pay",
    back: "Back",
    enterBillNumber: "Enter your meter number",
    enterAmount: "Amount in FCFA",
    paymentOptions: "Payment options",
    prepaid: "Prepaid (WOYOFAL)",
    postpaid: "Postpaid",
    domestic: "Domestic use",
    commercial: "Commercial use",
    success: "Payment successful!",
    uploadImage: "Attach image",
    uploadDesc: "Scan bank details",
    processing: "Processing...",
    ocrTitle: "Bank details",
    ocrDesc: "Upload an image of RIB or bank details",
    selectImage: "Select an image",
    detectedInfo: "Detected information",
    iban: "IBAN",
    rib: "RIB",
    beneficiary: "Beneficiary",
    confirmAndPay: "Confirm and pay",
    clear: "Clear",
  }, [language]);

  const toggleFavorite = (code: string) => {
    const updated = favorites.includes(code) ? favorites.filter(f => f !== code) : [...favorites, code];
    setFavorites(updated);
    localStorage.setItem("wind_payment_favorites", JSON.stringify(updated));
  };

  const paymentCategories = [
    { icon: FileText, label: language === "fr" ? "Factures" : "Bills", color: "bg-destructive/10 text-destructive", action: () => setCategory("senelec") },
    { icon: UtensilsCrossed, label: language === "fr" ? "Restauration" : "Dining", color: "bg-success/10 text-success", action: () => setCategory("businesses") },
    { icon: ShoppingBag, label: "Shopping", color: "bg-primary/10 text-primary", action: () => setCategory("businesses") },
    { icon: MapPin, label: language === "fr" ? "Tourisme" : "Tourism", color: "bg-secondary/20 text-secondary", action: () => setCategory("businesses") },
  ];

  const paymentTypes = [
    { icon: QrCode, label: text.payByQR, desc: text.scanMerchant, action: () => navigate("/scanner") },
    { icon: Store, label: text.merchant, desc: text.enterCode, action: () => setCategory("merchant") },
    { icon: ImagePlus, label: text.uploadImage, desc: text.uploadDesc, action: () => setCategory("ocr") },
    { icon: Store, label: language === "fr" ? "Entreprises" : "Businesses", desc: language === "fr" ? "Toutes les entreprises enregistrées" : "All registered businesses", action: () => setCategory("businesses") },
  ];

  const billProviders = [
    { id: "senelec", icon: Zap, label: text.senelec, color: "text-yellow-500", bgColor: "bg-yellow-500/10" },
    { id: "sde", icon: Droplets, label: text.sde, color: "text-blue-500", bgColor: "bg-blue-500/10" },
  ];

  const senelecOptions = [
    { id: "woyofal", label: text.prepaid, desc: "WOYOFAL - Recharge instantanée" },
    { id: "postpaid", label: text.postpaid, desc: language === "fr" ? "Facture mensuelle" : "Monthly bill" },
  ];

  const sdeOptions = [
    { id: "domestic", label: text.domestic, desc: language === "fr" ? "Compteur résidentiel" : "Residential meter" },
    { id: "commercial", label: text.commercial, desc: language === "fr" ? "Compteur professionnel" : "Business meter" },
  ];

  const recentPayments = [
    { name: "Orange Money", amount: "15,000", date: language === "fr" ? "3 mars" : "Mar 3" },
    { name: "SENELEC", amount: "25,500", date: language === "fr" ? "1 mars" : "Mar 1" },
    { name: "SDE", amount: "8,200", date: language === "fr" ? "28 fév" : "Feb 28" },
  ];

  const filteredBusinesses = useMemo(() => {
    if (!searchQuery) return registeredBusinesses;
    const q = searchQuery.toLowerCase();
    return registeredBusinesses.filter(b => b.name.toLowerCase().includes(q) || b.type.toLowerCase().includes(q));
  }, [searchQuery]);

  const favoriteBusinesses = registeredBusinesses.filter(b => favorites.includes(b.code));

  const handlePayment = () => {
    if (!billNumber || !amount) {
      toast.error(language === "fr" ? "Veuillez remplir tous les champs" : "Please fill all fields");
      return;
    }
    notifyPayment(selectedProvider || "Marchand", Number(amount));
    toast.success(text.success);
    setBillNumber("");
    setAmount("");
    setSelectedProvider(null);
    setCategory("main");
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      setUploadedImage(base64);
      processOCR(base64);
    };
    reader.readAsDataURL(file);
  };

  const processOCR = async (imageBase64: string) => {
    setIsProcessingOCR(true);
    
    try {
      const { data, error } = await supabase.functions.invoke("ocr-bank-details", {
        body: { image_base64: imageBase64 },
      });

      if (error) throw error;

      setOcrResult({
        iban: data?.iban || undefined,
        rib: data?.rib || data?.account_number || undefined,
        name: data?.name || undefined,
      });
      toast.success(language === "fr" ? "Coordonnées détectées !" : "Details detected!");
    } catch (err) {
      console.error("OCR error:", err);
      toast.error(language === "fr" ? "Erreur lors de l'analyse de l'image" : "Error analyzing image");
    } finally {
      setIsProcessingOCR(false);
    }
  };

  const handleOCRPayment = () => {
    if (!amount) {
      toast.error(language === "fr" ? "Veuillez entrer un montant" : "Please enter an amount");
      return;
    }
    toast.success(text.success);
    setUploadedImage(null);
    setOcrResult(null);
    setAmount("");
    setCategory("main");
  };

  return (
    <ServicePageLayout title={text.title} icon={CreditCard} iconColor="bg-secondary/20 text-gold-dark">
      <div className="space-y-6">
        {category === "main" && (
          <>
            {/* Search bar */}
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={language === "fr" ? "Rechercher par nom..." : "Search by name..."}
                className="w-full pl-9 pr-4 py-3 rounded-xl bg-muted border-0 text-sm text-foreground placeholder:text-muted-foreground/50 focus:ring-2 focus:ring-primary outline-none"
              />
            </div>

            {/* Categories */}
            <div>
              <h3 className="font-heading font-semibold text-foreground mb-3">
                {language === "fr" ? "Catégories" : "Categories"}
              </h3>
              <div className="grid grid-cols-4 gap-2">
                {paymentCategories.map((cat, i) => (
                  <motion.button
                    key={cat.label}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: i * 0.05 }}
                    onClick={cat.action}
                    className="flex flex-col items-center gap-2 p-3 rounded-xl bg-card border border-border hover:border-primary/30 transition-colors"
                  >
                    <div className={`w-10 h-10 rounded-full ${cat.color} flex items-center justify-center`}>
                      <cat.icon size={18} />
                    </div>
                    <span className="text-[10px] font-medium text-foreground text-center">{cat.label}</span>
                  </motion.button>
                ))}
              </div>
            </div>

            {/* Favorites */}
            {favoriteBusinesses.length > 0 && (
              <div>
                <h3 className="font-heading font-semibold text-foreground mb-3 flex items-center gap-2">
                  <Star size={14} className="text-secondary" />
                  {language === "fr" ? "Favoris" : "Favorites"}
                </h3>
                <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                  {favoriteBusinesses.map(biz => (
                    <motion.button
                      key={biz.code}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => { setMerchantCode(biz.code); setCategory("merchant"); }}
                      className="flex-shrink-0 flex items-center gap-2 px-3 py-2.5 rounded-xl bg-card border border-border hover:border-primary/30 transition-colors"
                    >
                      <span className="text-lg">{biz.emoji}</span>
                      <span className="text-xs font-medium text-foreground whitespace-nowrap">{biz.name}</span>
                    </motion.button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid gap-3">
              {paymentTypes.map((p, i) => (
                <motion.button
                  key={p.label}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.1 }}
                  onClick={p.action}
                  className="flex items-center gap-4 p-4 rounded-xl bg-card border border-border hover:border-primary/30 transition-colors"
                >
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                    <p.icon size={22} />
                  </div>
                  <div className="text-left">
                    <p className="font-medium text-foreground">{p.label}</p>
                    <p className="text-xs text-muted-foreground">{p.desc}</p>
                  </div>
                </motion.button>
              ))}
            </div>

            <div>
              <h3 className="font-heading font-semibold text-foreground mb-3">{text.bills}</h3>
              <div className="grid grid-cols-2 gap-3">
                {billProviders.map((provider) => (
                  <motion.button
                    key={provider.id}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    onClick={() => setCategory(provider.id as PaymentCategory)}
                    className={`p-4 rounded-xl ${provider.bgColor} border border-border hover:border-primary/30 transition-all flex flex-col items-center gap-2`}
                  >
                    <provider.icon size={28} className={provider.color} />
                    <span className="text-sm font-medium text-foreground">{provider.label}</span>
                  </motion.button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-sm font-medium text-muted-foreground mb-2 block">
                {language === "fr" ? "Code marchand" : "Merchant code"}
              </label>
              <input
                type="text"
                placeholder={text.enterCode}
                value={merchantCode}
                onChange={(e) => setMerchantCode(e.target.value)}
                className="w-full px-4 py-3.5 rounded-xl bg-muted border-0 text-foreground placeholder:text-muted-foreground/50 focus:ring-2 focus:ring-primary outline-none"
              />
            </div>

            <div>
              <h3 className="font-heading font-semibold text-foreground mb-3">{text.recentPayments}</h3>
              {recentPayments.map((p) => (
                <div key={p.name} className="flex items-center justify-between py-3 border-b border-border/50 last:border-0">
                  <div>
                    <p className="text-sm font-medium text-foreground">{p.name}</p>
                    <p className="text-xs text-muted-foreground">{p.date}</p>
                  </div>
                  <span className="text-sm font-semibold text-foreground">-{p.amount}</span>
                </div>
              ))}
            </div>
          </>
        )}

        {/* Merchant code payment */}
        {category === "merchant" && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
            <button onClick={() => setCategory("main")} className="text-sm text-primary flex items-center gap-1">
              ← {text.back}
            </button>

            <div className="p-4 rounded-xl bg-primary/10 border border-primary/20">
              <div className="flex items-center gap-2 mb-2">
                <Store size={20} className="text-primary" />
                <h3 className="font-bold text-foreground">{text.merchant}</h3>
              </div>
              <p className="text-xs text-muted-foreground">
                {language === "fr" ? "Entrez le code du marchand pour payer" : "Enter the merchant code to pay"}
              </p>
            </div>

            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1.5 block">{text.merchant}</label>
              <input
                type="text"
                placeholder={text.enterCode}
                value={merchantCode}
                onChange={(e) => setMerchantCode(e.target.value)}
                className="w-full px-4 py-3.5 rounded-xl bg-muted border-0 text-foreground text-lg font-bold placeholder:text-muted-foreground/50 focus:ring-2 focus:ring-primary outline-none tracking-widest text-center"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1.5 block">{text.amount}</label>
              <input
                type="number"
                placeholder={text.enterAmount}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-4 py-3.5 rounded-xl bg-muted border-0 text-foreground text-lg font-bold placeholder:text-muted-foreground/50 focus:ring-2 focus:ring-primary outline-none"
              />
            </div>

            <button
              disabled={!merchantCode || !amount}
              onClick={() => {
                notifyPayment(merchantCode || "Marchand", Number(amount));
                toast.success(text.success);
                setMerchantCode("");
                setAmount("");
                setCategory("main");
              }}
              className="w-full py-4 rounded-xl gradient-primary text-primary-foreground font-semibold disabled:opacity-40 flex items-center justify-center gap-2"
            >
              <CreditCard size={18} />
              {text.pay}
            </button>
          </motion.div>
        )}

        {/* OCR Image Upload */}
        {category === "ocr" && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
            <button onClick={() => setCategory("main")} className="text-sm text-primary flex items-center gap-1">
              ← {text.back}
            </button>

            <div className="p-4 rounded-xl bg-primary/10 border border-primary/20">
              <div className="flex items-center gap-2 mb-2">
                <ImagePlus size={20} className="text-primary" />
                <h3 className="font-bold text-foreground">{text.ocrTitle}</h3>
              </div>
              <p className="text-xs text-muted-foreground">{text.ocrDesc}</p>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleImageUpload}
              className="hidden"
            />

            {!uploadedImage ? (
              <button
                onClick={() => fileInputRef.current?.click()}
                className="w-full h-48 rounded-xl border-2 border-dashed border-border bg-muted/50 flex flex-col items-center justify-center gap-3 hover:border-primary/50 transition-colors"
              >
                <ImagePlus size={40} className="text-muted-foreground" />
                <span className="text-sm text-muted-foreground">{text.selectImage}</span>
              </button>
            ) : (
              <div className="relative">
                <img src={uploadedImage} alt="Uploaded" className="w-full h-48 object-cover rounded-xl" />
                <button
                  onClick={() => { setUploadedImage(null); setOcrResult(null); }}
                  className="absolute top-2 right-2 w-8 h-8 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center"
                >
                  <X size={16} />
                </button>
              </div>
            )}

            {isProcessingOCR && (
              <div className="flex items-center justify-center gap-3 p-4 rounded-xl bg-muted">
                <Loader2 size={20} className="animate-spin text-primary" />
                <span className="text-sm text-foreground">{text.processing}</span>
              </div>
            )}

            {ocrResult && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-3"
              >
                <h4 className="font-semibold text-foreground">{text.detectedInfo}</h4>
                
                <div className="p-4 rounded-xl bg-card border border-border space-y-3">
                  {ocrResult.name && (
                    <div>
                      <p className="text-xs text-muted-foreground">{text.beneficiary}</p>
                      <p className="text-sm font-medium text-foreground">{ocrResult.name}</p>
                    </div>
                  )}
                  {ocrResult.iban && (
                    <div>
                      <p className="text-xs text-muted-foreground">{text.iban}</p>
                      <p className="text-sm font-mono text-foreground">{ocrResult.iban}</p>
                    </div>
                  )}
                  {ocrResult.rib && (
                    <div>
                      <p className="text-xs text-muted-foreground">{text.rib}</p>
                      <p className="text-sm font-mono text-foreground">{ocrResult.rib}</p>
                    </div>
                  )}
                </div>

                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1.5 block">{text.amount}</label>
                  <input
                    type="number"
                    placeholder={text.enterAmount}
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-muted border-0 text-foreground placeholder:text-muted-foreground/50 focus:ring-2 focus:ring-primary outline-none"
                  />
                </div>

                <button
                  onClick={handleOCRPayment}
                  disabled={!amount}
                  className="w-full py-4 rounded-xl gradient-primary text-primary-foreground font-semibold disabled:opacity-40 flex items-center justify-center gap-2"
                >
                  <CreditCard size={18} />
                  {text.confirmAndPay} {amount && `${Number(amount).toLocaleString("fr-FR")} F`}
                </button>
              </motion.div>
            )}
          </motion.div>
        )}

        {/* Registered Businesses */}
        {category === "businesses" && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
            <button onClick={() => setCategory("main")} className="text-sm text-primary flex items-center gap-1">
              ← {text.back}
            </button>
            <div className="p-4 rounded-xl bg-primary/10 border border-primary/20">
              <h3 className="font-bold text-foreground mb-1">
                {language === "fr" ? "Entreprises enregistrées" : "Registered businesses"}
              </h3>
              <p className="text-xs text-muted-foreground">
                {language === "fr" ? "Payez directement les entreprises partenaires WinD" : "Pay WinD partner businesses directly"}
              </p>
            </div>
            <div className="space-y-2">
              {filteredBusinesses.map((biz, i) => (
                <motion.div
                  key={biz.code}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.03 }}
                  className="w-full flex items-center gap-3 p-3.5 rounded-2xl bg-card border border-border hover:border-primary/30 transition-all hover:shadow-md"
                >
                  <button onClick={() => { setMerchantCode(biz.code); setCategory("merchant"); }} className="flex items-center gap-3 flex-1 text-left">
                    <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${biz.color} flex items-center justify-center text-2xl shadow-sm`}>
                      {biz.emoji}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-foreground truncate">{biz.name}</p>
                      <p className="text-[10px] text-muted-foreground">{biz.type}</p>
                    </div>
                  </button>
                  <button onClick={() => toggleFavorite(biz.code)} className="p-2">
                    <Heart size={16} className={favorites.includes(biz.code) ? "fill-destructive text-destructive" : "text-muted-foreground"} />
                  </button>
                  <motion.button
                    whileTap={{ scale: 0.9 }}
                    onClick={() => { setMerchantCode(biz.code); setCategory("merchant"); }}
                    className="px-3 py-1.5 rounded-full bg-primary/10 text-primary text-xs font-semibold"
                  >
                    {language === "fr" ? "Payer" : "Pay"}
                  </motion.button>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}

        {/* SENELEC Payment */}
        {category === "senelec" && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
            <button onClick={() => setCategory("main")} className="text-sm text-primary flex items-center gap-1">
              ← {text.back}
            </button>

            <div className="p-4 rounded-xl bg-yellow-500/10 border border-yellow-500/20 flex items-center gap-3">
              <Zap size={32} className="text-yellow-500" />
              <div>
                <h3 className="font-bold text-foreground">{text.senelec}</h3>
                <p className="text-xs text-muted-foreground">Société Nationale d'Électricité</p>
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-muted-foreground mb-2 block">{text.paymentOptions}</label>
              <div className="space-y-2">
                {senelecOptions.map((opt) => (
                  <button
                    key={opt.id}
                    onClick={() => setSelectedProvider(opt.id)}
                    className={`w-full p-4 rounded-xl border text-left transition-all flex items-center gap-3 ${
                      selectedProvider === opt.id 
                        ? "border-primary bg-accent/50" 
                        : "border-border bg-card"
                    }`}
                  >
                    {selectedProvider === opt.id && <CheckCircle size={18} className="text-primary" />}
                    <div>
                      <p className="text-sm font-medium text-foreground">{opt.label}</p>
                      <p className="text-xs text-muted-foreground">{opt.desc}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1.5 block">{text.billNumber}</label>
              <input
                type="text"
                placeholder={text.enterBillNumber}
                value={billNumber}
                onChange={(e) => setBillNumber(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-muted border-0 text-foreground placeholder:text-muted-foreground/50 focus:ring-2 focus:ring-primary outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1.5 block">{text.amount}</label>
              <input
                type="number"
                placeholder={text.enterAmount}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-muted border-0 text-foreground placeholder:text-muted-foreground/50 focus:ring-2 focus:ring-primary outline-none"
              />
            </div>

            <button
              disabled={!billNumber || !amount || !selectedProvider}
              onClick={handlePayment}
              className="w-full py-4 rounded-xl gradient-primary text-primary-foreground font-semibold disabled:opacity-40 flex items-center justify-center gap-2"
            >
              <Zap size={18} />
              {text.pay} {amount && `${Number(amount).toLocaleString("fr-FR")} F`}
            </button>
          </motion.div>
        )}

        {/* SDE Payment */}
        {category === "sde" && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
            <button onClick={() => setCategory("main")} className="text-sm text-primary flex items-center gap-1">
              ← {text.back}
            </button>

            <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center gap-3">
              <Droplets size={32} className="text-blue-500" />
              <div>
                <h3 className="font-bold text-foreground">{text.sde}</h3>
                <p className="text-xs text-muted-foreground">Sénégalaise Des Eaux</p>
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-muted-foreground mb-2 block">{text.paymentOptions}</label>
              <div className="space-y-2">
                {sdeOptions.map((opt) => (
                  <button
                    key={opt.id}
                    onClick={() => setSelectedProvider(opt.id)}
                    className={`w-full p-4 rounded-xl border text-left transition-all flex items-center gap-3 ${
                      selectedProvider === opt.id 
                        ? "border-primary bg-accent/50" 
                        : "border-border bg-card"
                    }`}
                  >
                    {selectedProvider === opt.id && <CheckCircle size={18} className="text-primary" />}
                    <div>
                      <p className="text-sm font-medium text-foreground">{opt.label}</p>
                      <p className="text-xs text-muted-foreground">{opt.desc}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1.5 block">{text.billNumber}</label>
              <input
                type="text"
                placeholder={text.enterBillNumber}
                value={billNumber}
                onChange={(e) => setBillNumber(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-muted border-0 text-foreground placeholder:text-muted-foreground/50 focus:ring-2 focus:ring-primary outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1.5 block">{text.amount}</label>
              <input
                type="number"
                placeholder={text.enterAmount}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-muted border-0 text-foreground placeholder:text-muted-foreground/50 focus:ring-2 focus:ring-primary outline-none"
              />
            </div>

            <button
              disabled={!billNumber || !amount || !selectedProvider}
              onClick={handlePayment}
              className="w-full py-4 rounded-xl gradient-primary text-primary-foreground font-semibold disabled:opacity-40 flex items-center justify-center gap-2"
            >
              <Droplets size={18} />
              {text.pay} {amount && `${Number(amount).toLocaleString("fr-FR")} F`}
            </button>
          </motion.div>
        )}
      </div>
    </ServicePageLayout>
  );
};

export default PaymentsPage;
