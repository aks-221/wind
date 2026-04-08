import { useState } from "react";
import { motion } from "framer-motion";
import { Shield, Check, Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useLanguageStore } from "@/stores/languageStore";
import { toast } from "sonner";

const ADMIN_SETUP_CODE = "WIND-ADMIN-2024";

const AdminSetupPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { language } = useLanguageStore();
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSetup = async () => {
    if (code !== ADMIN_SETUP_CODE) {
      toast.error(language === "fr" ? "Code invalide" : "Invalid code");
      return;
    }
    if (!user) return;

    setLoading(true);
    const { data, error } = await supabase.rpc("activate_admin_role", { p_activation_code: code } as any);
    setLoading(false);

    if (error) {
      toast.error(error.message);
      return;
    }

    const result = data as any;
    if (result?.success) {
      toast.success(language === "fr" ? "Compte admin activé !" : "Admin account activated!");
      navigate("/admin");
    } else {
      toast.error(result?.error || "Erreur");
    }
  };

  return (
    <div className="min-h-screen bg-background max-w-md mx-auto flex flex-col items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full space-y-6 text-center"
      >
        <div className="w-16 h-16 rounded-2xl gradient-primary flex items-center justify-center mx-auto">
          <Shield size={28} className="text-primary-foreground" />
        </div>
        <div>
          <h1 className="text-xl font-heading font-bold text-foreground">
            {language === "fr" ? "Activation Admin" : "Admin Setup"}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {language === "fr" ? "Entrez le code d'activation administrateur" : "Enter the admin activation code"}
          </p>
        </div>

        <input
          type="password"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder={language === "fr" ? "Code d'activation" : "Activation code"}
          className="w-full px-4 py-4 rounded-xl bg-muted border-0 text-foreground text-center text-lg font-mono tracking-widest placeholder:text-muted-foreground/50 focus:ring-2 focus:ring-primary outline-none"
        />

        <button
          onClick={handleSetup}
          disabled={!code || loading}
          className="w-full py-4 rounded-xl gradient-primary text-primary-foreground font-semibold disabled:opacity-40 flex items-center justify-center gap-2"
        >
          {loading ? <Loader2 size={18} className="animate-spin" /> : <Check size={18} />}
          {language === "fr" ? "Activer" : "Activate"}
        </button>

        <button onClick={() => navigate("/")} className="text-sm text-muted-foreground">
          {language === "fr" ? "Retour" : "Back"}
        </button>
      </motion.div>
    </div>
  );
};

export default AdminSetupPage;
