import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import windLogo from "@/assets/wind-logo.png";
import { Eye, EyeOff, Lock, User, Mail, Phone, Building2, CheckCircle, FileText, MapPin, Loader2, Gift, Briefcase, Store, Truck, Stethoscope, ShoppingCart, UtensilsCrossed, Pill, Sparkles } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useLanguageStore } from "@/stores/languageStore";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

type AccountType = "client" | "agent" | "enterprise";
type SignupPath = "client" | "business" | null;
type Step = "path" | "type" | "info" | "kyc" | "complete";

const AuthPage = () => {
  const navigate = useNavigate();
  const { signIn, signUp } = useAuth();
  const { language } = useLanguageStore();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [signupPath, setSignupPath] = useState<SignupPath>(null);
  const [step, setStep] = useState<Step>("path");
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [accountType, setAccountType] = useState<AccountType>("client");
  const [ninea, setNinea] = useState("");
  const [rccm, setRccm] = useState("");
  const [address, setAddress] = useState("");
  const [businessType, setBusinessType] = useState("");
  const [legalForm, setLegalForm] = useState("");
  const [loading, setLoading] = useState(false);
  const [agentCode, setAgentCode] = useState("");
  const [referralCodeInput, setReferralCodeInput] = useState("");

  const text = useMemo(() => language === "fr" ? {
    welcome: "Bon retour !",
    createAccount: "Créer un compte",
    connectWallet: "Connectez-vous à votre portefeuille",
    joinWind: "Rejoignez WinD en quelques secondes",
    login: "Connexion",
    signup: "Inscription",
    clientSignup: "Inscription Client",
    clientSignupDesc: "Compte personnel pour envoyer, recevoir et payer",
    businessSignup: "Inscription Business",
    businessSignupDesc: "Agent WinD ou entreprise (supermarché, restaurant...)",
    accountType: "Type de compte",
    client: "Client",
    clientDesc: "Compte personnel",
    agent: "Agent WinD",
    agentDesc: "Gérez les opérations clients",
    enterprise: "Entreprise",
    enterpriseDesc: "Supermarché, restaurant, etc.",
    fullName: "Nom complet",
    businessName: "Nom de l'entreprise",
    email: "Email",
    password: "Mot de passe",
    phone: "Téléphone",
    ninea: "Numéro NINEA",
    rccm: "Numéro RCCM",
    address: "Adresse",
    businessTypeLabel: "Type d'entreprise",
    legalFormLabel: "Forme juridique",
    supermarket: "Supermarché",
    restaurant: "Restaurant",
    hospital: "Hôpital / Clinique",
    delivery: "Service de livraison",
    pharmacy: "Pharmacie",
    transport: "Transport",
    next: "Continuer",
    back: "Retour",
    createMyAccount: "Créer mon compte",
    connect: "Se connecter",
    kycTitle: "Vérification KYC",
    kycDesc: "Complétez votre vérification pour activer votre compte",
    kycInfo: "Les documents suivants sont requis pour les comptes professionnels",
    submitKYC: "Soumettre pour vérification",
    skipKYC: "Compléter plus tard",
    accountCreated: "Compte créé avec succès !",
    agentCodeGenerated: "Votre code agent",
    goToDashboard: "Accéder au tableau de bord",
    kycPending: "Votre demande KYC est en cours de vérification",
    tagline: "Votre portefeuille digital",
    referral: "Code de parrainage (optionnel)",
  } : {
    welcome: "Welcome back!",
    createAccount: "Create account",
    connectWallet: "Connect to your wallet",
    joinWind: "Join WinD in seconds",
    login: "Login",
    signup: "Sign up",
    clientSignup: "Client Signup",
    clientSignupDesc: "Personal account to send, receive and pay",
    businessSignup: "Business Signup",
    businessSignupDesc: "WinD Agent or business (supermarket, restaurant...)",
    accountType: "Account type",
    client: "Client",
    clientDesc: "Personal account",
    agent: "WinD Agent",
    agentDesc: "Manage client operations",
    enterprise: "Business",
    enterpriseDesc: "Supermarket, restaurant, etc.",
    fullName: "Full name",
    businessName: "Business name",
    email: "Email",
    password: "Password",
    phone: "Phone",
    ninea: "NINEA number",
    rccm: "RCCM number",
    address: "Address",
    businessTypeLabel: "Business type",
    legalFormLabel: "Legal form",
    supermarket: "Supermarket",
    restaurant: "Restaurant",
    hospital: "Hospital / Clinic",
    delivery: "Delivery service",
    pharmacy: "Pharmacy",
    transport: "Transport",
    next: "Continue",
    back: "Back",
    createMyAccount: "Create my account",
    connect: "Sign in",
    kycTitle: "KYC Verification",
    kycDesc: "Complete verification to activate your account",
    kycInfo: "The following documents are required for professional accounts",
    submitKYC: "Submit for verification",
    skipKYC: "Complete later",
    accountCreated: "Account created successfully!",
    agentCodeGenerated: "Your agent code",
    goToDashboard: "Go to dashboard",
    kycPending: "Your KYC request is being reviewed",
    tagline: "Your digital wallet",
    referral: "Referral code (optional)",
  }, [language]);

  const businessAccountTypes = [
    { value: "agent" as AccountType, label: text.agent, desc: text.agentDesc, icon: Briefcase },
    { value: "enterprise" as AccountType, label: text.enterprise, desc: text.enterpriseDesc, icon: Building2 },
  ];

  const businessTypes = [
    { value: "supermarket", label: text.supermarket, icon: ShoppingCart },
    { value: "restaurant", label: text.restaurant, icon: UtensilsCrossed },
    { value: "pharmacy", label: text.pharmacy, icon: Pill },
    { value: "hospital", label: text.hospital, icon: Stethoscope },
    { value: "transport", label: text.transport, icon: Truck },
    { value: "delivery", label: text.delivery, icon: Truck },
  ];

  const legalForms = [
    { value: "sarl", label: "SARL", icon: Building2, desc: "Société à Responsabilité Limitée" },
    { value: "sa", label: "SA", icon: Building2, desc: "Société Anonyme" },
    { value: "sas", label: "SAS", icon: Building2, desc: "Société par Actions Simplifiée" },
    { value: "ei", label: "EI", icon: User, desc: "Entreprise Individuelle" },
    { value: "gie", label: "GIE", icon: Store, desc: "Groupement d'Intérêt Économique" },
    { value: "suarl", label: "SUARL", icon: Building2, desc: "Société Unipersonnelle à Responsabilité Limitée" },
  ];

  const generateAgentCode = () => {
    const prefix = accountType === "agent" ? "AG" : "EN";
    const randomPart = Math.random().toString(36).substring(2, 8).toUpperCase();
    return `${prefix}-${randomPart}`;
  };

  const handleSubmit = async () => {
    setLoading(true);
    if (mode === "signup") {
      const { data, error } = await signUp(email, password, name, phone);
      if (error) { toast.error(error.message); setLoading(false); return; }
      if (data?.user) {
        const profileUpdate: any = { account_type: accountType };
        if (accountType === "agent" || accountType === "enterprise") {
          profileUpdate.ninea_number = ninea;
          profileUpdate.rccm_number = rccm;
          profileUpdate.address = address;
          if (accountType === "enterprise") {
            profileUpdate.business_name = name;
            profileUpdate.enterprise_type = businessType;
          }
        }
        await supabase.from("profiles").update(profileUpdate).eq("id", data.user.id);
        if (referralCodeInput) {
          const { data: referrer } = await supabase.from("profiles").select("id").eq("referral_code", referralCodeInput.toUpperCase()).single();
          if (referrer) {
            await supabase.from("referrals").insert({ referrer_id: referrer.id, referred_id: data.user.id, referral_code: referralCodeInput.toUpperCase() });
          }
        }
        if (accountType === "agent" || accountType === "enterprise") {
          const code = generateAgentCode();
          setAgentCode(code);
          if (ninea || rccm) {
            await supabase.from("kyc_requests").insert({ user_id: data.user.id, document_type: accountType === "agent" ? "agent_registration" : "business_registration", notes: JSON.stringify({ ninea, rccm, address, businessType, legalForm }) });
          }
          setStep("complete");
        } else {
          toast.success(text.accountCreated);
          navigate("/");
        }
      }
    } else {
      const { error } = await signIn(email, password);
      if (error) { toast.error(error.message); setLoading(false); return; }
      const { data: profile } = await supabase.from("profiles").select("account_type").eq("id", (await supabase.auth.getUser()).data.user?.id).single();
      if (profile?.account_type === "agent") navigate("/agent-dashboard");
      else if (profile?.account_type === "enterprise") navigate("/supermarket-dashboard");
      else navigate("/");
    }
    setLoading(false);
  };

  const handleNextStep = () => {
    if (step === "type") setStep("info");
    else if (step === "info" && (accountType === "agent" || accountType === "enterprise")) setStep("kyc");
    else handleSubmit();
  };

  // Complete step
  if (step === "complete" && mode === "signup") {
    return (
      <div className="min-h-screen bg-background max-w-md mx-auto flex flex-col items-center justify-center px-6">
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="w-20 h-20 rounded-full bg-success/20 flex items-center justify-center mb-6">
          <CheckCircle size={40} className="text-success" />
        </motion.div>
        <h2 className="text-2xl font-heading font-bold text-foreground text-center mb-2">{text.accountCreated}</h2>
        {agentCode && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-4 p-6 rounded-2xl bg-primary/10 border border-primary/20 text-center">
            <p className="text-sm text-muted-foreground mb-2">{text.agentCodeGenerated}</p>
            <p className="text-3xl font-mono font-bold text-primary">{agentCode}</p>
          </motion.div>
        )}
        <p className="text-sm text-muted-foreground text-center mt-4 mb-6">{text.kycPending}</p>
        <button onClick={() => navigate(accountType === "agent" ? "/agent-dashboard" : "/")} className="w-full py-4 rounded-xl gradient-primary text-primary-foreground font-semibold">
          {text.goToDashboard}
        </button>
      </div>
    );
  }

  const inputClass = "w-full pl-11 pr-4 py-3.5 rounded-2xl bg-muted/70 border border-border/50 text-foreground placeholder:text-muted-foreground/50 focus:ring-2 focus:ring-primary focus:border-primary/30 outline-none transition-all text-sm";

  return (
    <div className="min-h-screen bg-background max-w-md mx-auto flex flex-col relative overflow-hidden">
      {/* Background decorative elements */}
      <div className="absolute top-0 left-0 w-full h-80 overflow-hidden pointer-events-none">
        <div className="absolute -top-20 -left-20 w-60 h-60 rounded-full bg-primary/[0.06] blur-3xl" />
        <div className="absolute -top-10 right-0 w-48 h-48 rounded-full bg-primary/[0.04] blur-2xl" />
      </div>

      <div className="flex-1 flex flex-col items-center justify-center px-6 py-8 relative z-10">
        {/* Logo & Branding */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="mb-8 text-center"
        >
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.1, duration: 0.5 }}
            className="relative inline-block mb-4"
          >
            <div className="absolute inset-0 rounded-3xl bg-primary/10 blur-xl scale-150" />
            <div className="w-28 h-28 rounded-3xl bg-white/[0.08] dark:bg-white/[0.05] backdrop-blur-sm flex items-center justify-center border border-primary/10 shadow-xl">
              <img src={windLogo} alt="WinD" className="w-20 h-20 mx-auto object-contain relative z-10 rounded-2xl" />
            </div>
          </motion.div>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}>
            <h1 className="text-2xl font-heading font-bold text-foreground mb-1">
              {mode === "login" ? text.welcome : text.createAccount}
            </h1>
            <p className="text-sm text-muted-foreground">
              {mode === "login" ? text.connectWallet : text.joinWind}
            </p>
          </motion.div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.5 }}
          className="w-full space-y-5"
        >
          {/* Premium Toggle */}
          <div className="flex bg-muted/60 backdrop-blur-sm rounded-2xl p-1.5 border border-border/30">
            <button
              onClick={() => { setMode("login"); setStep("path"); setSignupPath(null); }}
              className={`flex-1 py-3 rounded-xl text-sm font-semibold transition-all duration-300 ${mode === "login" ? "bg-card text-foreground shadow-lg shadow-primary/5" : "text-muted-foreground hover:text-foreground"}`}
            >
              {text.login}
            </button>
            <button
              onClick={() => { setMode("signup"); setStep("path"); setSignupPath(null); }}
              className={`flex-1 py-3 rounded-xl text-sm font-semibold transition-all duration-300 ${mode === "signup" ? "bg-card text-foreground shadow-lg shadow-primary/5" : "text-muted-foreground hover:text-foreground"}`}
            >
              {text.signup}
            </button>
          </div>

          <AnimatePresence mode="wait">
            {/* LOGIN FORM */}
            {mode === "login" && (
              <motion.div key="login" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className="space-y-4">
                <div className="relative group">
                  <Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors" />
                  <input type="email" placeholder={text.email} value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
                </div>
                <div className="relative group">
                  <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors" />
                  <input type={showPassword ? "text" : "password"} placeholder={text.password} value={password} onChange={(e) => setPassword(e.target.value)} className={`${inputClass} pr-12`} />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors">
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                <motion.button
                  whileTap={{ scale: 0.98 }}
                  onClick={handleSubmit}
                  disabled={loading}
                  className="w-full py-4 rounded-2xl gradient-primary text-primary-foreground font-bold text-sm shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {loading ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={16} />}
                  {loading ? "..." : text.connect}
                </motion.button>
              </motion.div>
            )}

            {/* SIGNUP PATH SELECTION */}
            {mode === "signup" && step === "path" && (
              <motion.div key="path" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-3">
                <motion.button
                  whileTap={{ scale: 0.98 }}
                  onClick={() => { setSignupPath("client"); setAccountType("client"); setStep("info"); }}
                  className="w-full p-5 rounded-2xl border border-border/50 bg-card/80 backdrop-blur-sm hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5 transition-all flex items-center gap-4 group"
                >
                  <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                    <User size={26} className="text-primary" />
                  </div>
                  <div className="text-left flex-1">
                    <p className="font-bold text-foreground">{text.clientSignup}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{text.clientSignupDesc}</p>
                  </div>
                </motion.button>

                <motion.button
                  whileTap={{ scale: 0.98 }}
                  onClick={() => { setSignupPath("business"); setStep("type"); }}
                  className="w-full p-5 rounded-2xl border border-border/50 bg-card/80 backdrop-blur-sm hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5 transition-all flex items-center gap-4 group"
                >
                  <div className="w-14 h-14 rounded-2xl bg-accent flex items-center justify-center group-hover:bg-accent/80 transition-colors">
                    <Briefcase size={26} className="text-primary" />
                  </div>
                  <div className="text-left flex-1">
                    <p className="font-bold text-foreground">{text.businessSignup}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{text.businessSignupDesc}</p>
                  </div>
                </motion.button>
              </motion.div>
            )}

            {/* BUSINESS TYPE SELECTION */}
            {mode === "signup" && step === "type" && signupPath === "business" && (
              <motion.div key="type" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{text.accountType}</label>
                <div className="space-y-2">
                  {businessAccountTypes.map((type) => (
                    <button
                      key={type.value}
                      onClick={() => setAccountType(type.value)}
                      className={`w-full p-4 rounded-2xl border text-left transition-all flex items-center gap-4 ${accountType === type.value ? "border-primary bg-primary/5 shadow-md shadow-primary/10" : "border-border/50 bg-card/80 hover:border-primary/20"}`}
                    >
                      <div className={`w-12 h-12 rounded-xl flex items-center justify-center transition-colors ${accountType === type.value ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground"}`}>
                        <type.icon size={22} />
                      </div>
                      <div className="flex-1">
                        <p className={`font-semibold ${accountType === type.value ? "text-primary" : "text-foreground"}`}>{type.label}</p>
                        <p className="text-xs text-muted-foreground">{type.desc}</p>
                      </div>
                      {accountType === type.value && <CheckCircle size={20} className="text-primary" />}
                    </button>
                  ))}
                </div>

                {accountType === "enterprise" && (
                  <>
                    <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{text.businessTypeLabel}</label>
                    <div className="grid grid-cols-3 gap-2">
                      {businessTypes.map((bt) => (
                        <button
                          key={bt.value}
                          onClick={() => setBusinessType(bt.value)}
                          className={`p-3 rounded-xl border text-center transition-all ${businessType === bt.value ? "border-primary bg-primary/5" : "border-border/50 bg-card/80"}`}
                        >
                          <bt.icon size={18} className={`mx-auto mb-1 ${businessType === bt.value ? "text-primary" : "text-muted-foreground"}`} />
                          <span className="text-[10px] font-medium text-foreground">{bt.label}</span>
                        </button>
                      ))}
                    </div>

                    <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{text.legalFormLabel}</label>
                    <div className="grid grid-cols-2 gap-2">
                      {legalForms.map((form) => (
                        <button
                          key={form.value}
                          onClick={() => setLegalForm(form.value)}
                          className={`p-3 rounded-xl border text-left transition-all ${legalForm === form.value ? "border-primary bg-primary/5" : "border-border/50 bg-card/80"}`}
                        >
                          <span className={`text-sm font-bold ${legalForm === form.value ? "text-primary" : "text-foreground"}`}>{form.label}</span>
                          <p className="text-[9px] text-muted-foreground mt-0.5">{form.desc}</p>
                        </button>
                      ))}
                    </div>
                  </>
                )}

                <div className="flex gap-2 pt-2">
                  <button onClick={() => { setStep("path"); setSignupPath(null); }} className="flex-1 py-3.5 rounded-2xl bg-muted text-foreground font-medium">{text.back}</button>
                  <motion.button whileTap={{ scale: 0.98 }} onClick={() => setStep("info")} className="flex-1 py-3.5 rounded-2xl gradient-primary text-primary-foreground font-bold shadow-lg shadow-primary/20">{text.next}</motion.button>
                </div>
              </motion.div>
            )}

            {/* INFO FORM */}
            {mode === "signup" && step === "info" && (
              <motion.div key="info" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-3.5">
                <div className="relative group">
                  <User size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors" />
                  <input type="text" placeholder={accountType === "enterprise" ? text.businessName : text.fullName} value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
                </div>
                <div className="relative group">
                  <Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors" />
                  <input type="email" placeholder={text.email} value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
                </div>
                <div className="relative group">
                  <Phone size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors" />
                  <input type="tel" placeholder={text.phone} value={phone} onChange={(e) => setPhone(e.target.value)} className={inputClass} />
                </div>
                <div className="relative group">
                  <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors" />
                  <input type={showPassword ? "text" : "password"} placeholder={text.password} value={password} onChange={(e) => setPassword(e.target.value)} className={`${inputClass} pr-12`} />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                <div className="relative group">
                  <Gift size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors" />
                  <input type="text" placeholder={text.referral} value={referralCodeInput} onChange={(e) => setReferralCodeInput(e.target.value)} className={inputClass} />
                </div>

                <div className="flex gap-2 pt-2">
                  <button onClick={() => { if (signupPath === "client") { setStep("path"); setSignupPath(null); } else setStep("type"); }} className="flex-1 py-3.5 rounded-2xl bg-muted text-foreground font-medium">{text.back}</button>
                  <motion.button
                    whileTap={{ scale: 0.98 }}
                    onClick={handleNextStep}
                    disabled={loading}
                    className="flex-1 py-3.5 rounded-2xl gradient-primary text-primary-foreground font-bold shadow-lg shadow-primary/20 disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {loading ? <Loader2 size={16} className="animate-spin" /> : null}
                    {accountType === "client" ? text.createMyAccount : text.next}
                  </motion.button>
                </div>
              </motion.div>
            )}

            {/* KYC STEP */}
            {mode === "signup" && step === "kyc" && (
              <motion.div key="kyc" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
                <div className="text-center mb-2">
                  <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-3">
                    <FileText size={28} className="text-primary" />
                  </div>
                  <h3 className="text-lg font-heading font-bold text-foreground">{text.kycTitle}</h3>
                  <p className="text-xs text-muted-foreground mt-1">{text.kycDesc}</p>
                </div>

                <div className="relative group">
                  <Building2 size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <input type="text" placeholder={text.ninea} value={ninea} onChange={(e) => setNinea(e.target.value)} className={inputClass} />
                </div>
                <div className="relative group">
                  <FileText size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <input type="text" placeholder={text.rccm} value={rccm} onChange={(e) => setRccm(e.target.value)} className={inputClass} />
                </div>
                <div className="relative group">
                  <MapPin size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <input type="text" placeholder={text.address} value={address} onChange={(e) => setAddress(e.target.value)} className={inputClass} />
                </div>

                <p className="text-[10px] text-muted-foreground text-center px-4">{text.kycInfo}</p>

                <div className="flex gap-2 pt-2">
                  <button onClick={() => setStep("info")} className="flex-1 py-3.5 rounded-2xl bg-muted text-foreground font-medium">{text.back}</button>
                  <motion.button
                    whileTap={{ scale: 0.98 }}
                    onClick={handleSubmit}
                    disabled={loading}
                    className="flex-1 py-3.5 rounded-2xl gradient-primary text-primary-foreground font-bold shadow-lg shadow-primary/20 disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {loading ? <Loader2 size={16} className="animate-spin" /> : null}
                    {text.createMyAccount}
                  </motion.button>
                </div>

                <button onClick={() => { setStep("info"); handleSubmit(); }} className="w-full text-center text-xs text-muted-foreground hover:text-foreground transition-colors py-2">
                  {text.skipKYC}
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>

      {/* Bottom branding */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }} className="text-center pb-6 relative z-10">
        <p className="text-[10px] text-muted-foreground/50">WinD © 2026 • {text.tagline}</p>
      </motion.div>
    </div>
  );
};

export default AuthPage;
