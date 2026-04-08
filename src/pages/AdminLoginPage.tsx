import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { Shield, Lock, Mail, ArrowLeft, Loader2, Eye, EyeOff } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useLanguageStore } from "@/stores/languageStore";
import { toast } from "sonner";
import windLogo from "@/assets/wind-logo-new.png";

const AdminLoginPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { language } = useLanguageStore();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<"login" | "code">("login");
  const [activationCode, setActivationCode] = useState("");

  const t = useMemo(() => language === "fr" ? {
    title: "Connexion Admin",
    subtitle: "Accès réservé aux administrateurs",
    email: "Email",
    password: "Mot de passe",
    login: "Se connecter",
    logging: "Connexion...",
    activationTitle: "Activation Admin",
    activationDesc: "Entrez le code d'activation administrateur",
    code: "Code d'activation",
    activate: "Activer",
    back: "Retour",
    error: "Identifiants incorrects",
    notAdmin: "Vous n'avez pas les droits administrateur",
    success: "Connexion admin réussie",
  } : {
    title: "Admin Login",
    subtitle: "Restricted to administrators",
    email: "Email",
    password: "Password",
    login: "Sign in",
    logging: "Signing in...",
    activationTitle: "Admin Activation",
    activationDesc: "Enter the admin activation code",
    code: "Activation code",
    activate: "Activate",
    back: "Back",
    error: "Invalid credentials",
    notAdmin: "You don't have admin privileges",
    success: "Admin login successful",
  }, [language]);

  const handleLogin = async () => {
    setLoading(true);
    try {
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (authError) {
        toast.error(t.error);
        setLoading(false);
        return;
      }

      const userId = authData.user?.id;
      if (!userId) { toast.error(t.error); setLoading(false); return; }

      // Check if user has admin role
      const { data: roleData } = await supabase.from("user_roles")
        .select("role")
        .eq("user_id", userId)
        .eq("role", "admin")
        .maybeSingle();

      if (roleData) {
        toast.success(t.success);
        navigate("/admin");
      } else {
        // Show activation code step
        setStep("code");
      }
    } catch {
      toast.error(t.error);
    }
    setLoading(false);
  };

  const handleActivate = async () => {
    setLoading(true);
    const { data, error } = await supabase.rpc("activate_admin_role", {
      p_activation_code: activationCode.trim(),
    });

    if (error) {
      toast.error(error.message);
      setLoading(false);
      return;
    }

    const result = data as any;
    if (result?.success) {
      toast.success(t.success);
      navigate("/admin");
    } else {
      toast.error(result?.error || t.notAdmin);
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-background max-w-md mx-auto flex flex-col">
      <motion.header
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center gap-3 px-5 pt-6 pb-4"
      >
        <button onClick={() => navigate("/")} className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center">
          <ArrowLeft size={18} className="text-foreground" />
        </button>
        <h1 className="text-lg font-heading font-bold text-foreground">{t.title}</h1>
      </motion.header>

      <div className="flex-1 flex flex-col items-center justify-center px-6 pb-12">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full space-y-6"
        >
          <div className="text-center mb-8">
            <div className="w-20 h-20 rounded-2xl gradient-primary mx-auto flex items-center justify-center mb-4 shadow-lg shadow-primary/20">
              <img src={windLogo} alt="WinD" className="w-12 h-12 object-contain" />
            </div>
            <h2 className="text-xl font-heading font-bold text-foreground">{step === "login" ? t.title : t.activationTitle}</h2>
            <p className="text-sm text-muted-foreground mt-1">{step === "login" ? t.subtitle : t.activationDesc}</p>
          </div>

          {step === "login" && (
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-muted-foreground mb-1.5 block">{t.email}</label>
                <div className="relative">
                  <Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@wind.sn"
                    className="w-full pl-11 pr-4 py-3.5 rounded-xl bg-muted border-0 text-foreground placeholder:text-muted-foreground/50 focus:ring-2 focus:ring-primary outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-muted-foreground mb-1.5 block">{t.password}</label>
                <div className="relative">
                  <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-11 pr-12 py-3.5 rounded-xl bg-muted border-0 text-foreground placeholder:text-muted-foreground/50 focus:ring-2 focus:ring-primary outline-none"
                  />
                  <button onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground">
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button
                onClick={handleLogin}
                disabled={loading || !email || !password}
                className="w-full py-4 rounded-xl gradient-primary text-primary-foreground font-semibold disabled:opacity-40 flex items-center justify-center gap-2"
              >
                {loading ? <Loader2 size={18} className="animate-spin" /> : <Shield size={18} />}
                {loading ? t.logging : t.login}
              </button>
            </div>
          )}

          {step === "code" && (
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-muted-foreground mb-1.5 block">{t.code}</label>
                <div className="relative">
                  <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="text"
                    value={activationCode}
                    onChange={(e) => setActivationCode(e.target.value)}
                    placeholder="WIND-ADMIN-XXXX"
                    className="w-full pl-11 pr-4 py-3.5 rounded-xl bg-muted border-0 text-foreground font-mono text-center tracking-widest placeholder:text-muted-foreground/50 focus:ring-2 focus:ring-primary outline-none"
                  />
                </div>
              </div>

              <button
                onClick={handleActivate}
                disabled={loading || !activationCode}
                className="w-full py-4 rounded-xl gradient-primary text-primary-foreground font-semibold disabled:opacity-40 flex items-center justify-center gap-2"
              >
                {loading ? <Loader2 size={18} className="animate-spin" /> : <Shield size={18} />}
                {loading ? t.logging : t.activate}
              </button>

              <button onClick={() => setStep("login")} className="w-full py-3 text-sm text-muted-foreground hover:text-foreground">
                ← {t.back}
              </button>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
};

export default AdminLoginPage;
