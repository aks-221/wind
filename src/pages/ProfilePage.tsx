import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  User, ChevronRight, Shield, Smartphone, Bell,
  LogOut, Lock, Eye, Fingerprint, Moon, Globe, ArrowLeft, Sun,
  Mail, Phone, MapPin, Languages, MessageCircle, Settings, Check, Loader2, Camera, Building2, Briefcase, Timer,
  Upload, CheckCircle2
} from "lucide-react";
import windLogo from "@/assets/wind-logo.png";
import { useThemeStore } from "@/stores/themeStore";
import { useLanguageStore } from "@/stores/languageStore";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";

type ProfileData = {
  full_name: string | null;
  phone: string | null;
  address: string | null;
  is_verified: boolean | null;
  avatar_url: string | null;
  account_type: string | null;
  business_name: string | null;
  ninea_number: string | null;
  rccm_number: string | null;
  enterprise_type: string | null;
  legal_structure: string | null;
};

// Security settings stored in localStorage
const SECURITY_KEY = "wind_security_settings";
const getSecuritySettings = () => {
  try {
    const raw = localStorage.getItem(SECURITY_KEY);
    return raw ? JSON.parse(raw) : { biometrics: false, twoFactor: false, hideBalance: false, autoLock: true, autoLockMinutes: 5 };
  } catch { return { biometrics: false, twoFactor: false, hideBalance: false, autoLock: true, autoLockMinutes: 5 }; }
};
const saveSecuritySettings = (s: any) => localStorage.setItem(SECURITY_KEY, JSON.stringify(s));

const ProfilePage = () => {
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState<"main" | "personal" | "security" | "devices" | "notifications" | "edit" | "change-pin" | "auto-lock">("main");
  const { isDark, toggle: toggleTheme } = useThemeStore();
  const { language, setLanguage, t } = useLanguageStore();
  const { user, signOut } = useAuth();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [editField, setEditField] = useState<string>("");
  const [editValue, setEditValue] = useState<string>("");
  const [saving, setSaving] = useState(false);
  const [secSettings, setSecSettings] = useState(getSecuritySettings);
  const [notifications, setNotifications] = useState({
    push: true, sms: false, email: true, transactions: true, promotions: false, security: true
  });

  // PIN change state
  const [currentPin, setCurrentPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");

  useEffect(() => {
    if (!user) return;
    supabase.from("profiles")
      .select("full_name, phone, address, is_verified, avatar_url, account_type, business_name, ninea_number, rccm_number, enterprise_type, legal_structure")
      .eq("id", user.id).single()
      .then(({ data }) => { if (data) setProfile(data as ProfileData); });
  }, [user]);

  const displayName = profile?.full_name || user?.user_metadata?.full_name || "Utilisateur";
  const displayPhone = profile?.phone || "";
  const initials = displayName.split(" ").map((n: string) => n[0]).join("").slice(0, 2).toUpperCase();
  const isEnterprise = profile?.account_type === "enterprise";
  const isAgent = profile?.account_type === "agent";

  const openEdit = (field: string, currentValue: string) => {
    setEditField(field);
    setEditValue(currentValue || "");
    setActiveSection("edit");
  };

  const saveField = async () => {
    if (!user || !editField) return;
    setSaving(true);
    const { error } = await supabase.from("profiles").update({ [editField]: editValue }).eq("id", user.id);
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    setProfile(prev => prev ? { ...prev, [editField]: editValue } : prev);
    toast.success(language === "fr" ? "Mis à jour" : "Updated");
    setActiveSection("personal");
  };

  const updateSecSetting = (key: string, value: any) => {
    const updated = { ...secSettings, [key]: value };
    setSecSettings(updated);
    saveSecuritySettings(updated);
    toast.success(language === "fr" ? "Paramètre mis à jour" : "Setting updated");
  };

  const handlePinChange = () => {
    const storedPin = localStorage.getItem("wind_pin") || "1234";
    if (currentPin !== storedPin) {
      toast.error(language === "fr" ? "Code actuel incorrect" : "Current PIN is incorrect");
      return;
    }
    if (newPin.length !== 4 || !/^\d{4}$/.test(newPin)) {
      toast.error(language === "fr" ? "Le nouveau code doit être 4 chiffres" : "New PIN must be 4 digits");
      return;
    }
    if (newPin !== confirmPin) {
      toast.error(language === "fr" ? "Les codes ne correspondent pas" : "PINs don't match");
      return;
    }
    localStorage.setItem("wind_pin", newPin);
    toast.success(language === "fr" ? "Code PIN modifié avec succès" : "PIN changed successfully");
    setCurrentPin(""); setNewPin(""); setConfirmPin("");
    setActiveSection("security");
  };

  const fieldLabels: Record<string, string> = {
    full_name: t('full_name'),
    phone: t('phone_number'),
    address: t('address'),
    business_name: language === "fr" ? "Nom de l'entreprise" : "Business name",
    ninea_number: "NINEA",
    rccm_number: "RCCM",
  };

  const menuItems = [
    { icon: User, label: t('personal_info'), section: "personal" as const },
    { icon: Shield, label: t('security'), section: "security" as const },
    { icon: Smartphone, label: t('connected_devices'), section: "devices" as const },
    { icon: Bell, label: t('notifications'), section: "notifications" as const },
  ];

  const devices = [
    { name: "iPhone 14 Pro", os: "iOS 17.2", lastSeen: t('active_now'), current: true },
    { name: "Samsung Galaxy S23", os: "Android 14", lastSeen: language === "fr" ? "Il y a 3 jours" : "3 days ago", current: false },
  ];

  const autoLockOptions = [1, 2, 5, 10, 15, 30];

  const getTitle = () => {
    switch(activeSection) {
      case "personal": return t('personal_info');
      case "security": return t('security');
      case "devices": return t('connected_devices');
      case "notifications": return t('notifications');
      case "edit": return fieldLabels[editField] || "Modifier";
      case "change-pin": return language === "fr" ? "Changer le code PIN" : "Change PIN";
      case "auto-lock": return language === "fr" ? "Verrouillage automatique" : "Auto-lock";
      default: return t('profile');
    }
  };

  const handleBack = () => {
    if (activeSection === "edit") setActiveSection("personal");
    else if (activeSection === "change-pin" || activeSection === "auto-lock") setActiveSection("security");
    else if (activeSection !== "main") setActiveSection("main");
    else navigate("/");
  };

  const handleLogout = async () => { await signOut(); navigate("/auth"); };

  const personalFields = [
    { icon: User, field: "full_name", value: displayName, label: t('full_name') },
    { icon: Phone, field: "phone", value: displayPhone, label: t('phone_number') },
    { icon: Mail, field: null, value: user?.email || "", label: t('email_address') },
    { icon: MapPin, field: "address", value: profile?.address || "", label: t('address') },
    ...(isEnterprise || isAgent ? [
      { icon: Building2, field: "business_name", value: profile?.business_name || "", label: language === "fr" ? "Nom entreprise" : "Business name" },
      { icon: Briefcase, field: "legal_structure", value: profile?.legal_structure || "", label: language === "fr" ? "Structure juridique" : "Legal structure" },
      { icon: Briefcase, field: "ninea_number", value: profile?.ninea_number || "", label: "NINEA" },
      { icon: Briefcase, field: "rccm_number", value: profile?.rccm_number || "", label: "RCCM" },
    ] : []),
  ];

  return (
    <div className="min-h-screen bg-background max-w-md mx-auto pb-8">
      <motion.header
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center gap-3 px-5 pt-6 pb-4 sticky top-0 bg-background/80 backdrop-blur-lg z-40"
      >
        <button onClick={handleBack} className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center">
          <ArrowLeft size={18} className="text-foreground" />
        </button>
        <h1 className="text-lg font-heading font-bold text-foreground">{getTitle()}</h1>
      </motion.header>

      <div className="px-5">
        <AnimatePresence mode="wait">
          {activeSection === "main" && (
            <motion.div key="main" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-6">
              <div className="text-center py-6">
                <div className="relative w-20 h-20 mx-auto mb-3">
                  <div className="w-20 h-20 rounded-full gradient-primary flex items-center justify-center text-primary-foreground text-2xl font-bold">
                    {initials}
                  </div>
                  <button
                    onClick={() => openEdit("full_name", displayName)}
                    className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-card border border-border flex items-center justify-center"
                  >
                    <Camera size={12} className="text-muted-foreground" />
                  </button>
                </div>
                <h2 className="font-heading font-bold text-foreground text-lg">{displayName}</h2>
                <p className="text-sm text-muted-foreground">{displayPhone}</p>
                <p className="text-xs text-muted-foreground">{user?.email}</p>
                {(isEnterprise || isAgent) && (
                  <span className="inline-block mt-1 px-2 py-0.5 text-[10px] rounded-full bg-primary/10 text-primary font-medium">
                    {profile?.account_type === "agent" ? "Agent WinD" : profile?.enterprise_type || "Entreprise"}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-4 p-4 rounded-xl bg-card border border-border">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                  {isDark ? <Moon size={18} /> : <Sun size={18} />}
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-foreground">{t('dark_mode')}</p>
                  <p className="text-xs text-muted-foreground">{isDark ? t('enabled') : t('disabled')}</p>
                </div>
                <Switch checked={isDark} onCheckedChange={toggleTheme} />
              </div>

              <div className="flex items-center gap-4 p-4 rounded-xl bg-card border border-border">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                  <Languages size={18} />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-foreground">{t('language')}</p>
                  <p className="text-xs text-muted-foreground">{language === 'fr' ? 'Français' : 'English'}</p>
                </div>
                <button onClick={() => setLanguage(language === 'fr' ? 'en' : 'fr')} className="text-primary font-medium text-sm">
                  {language === 'fr' ? 'EN' : 'FR'}
                </button>
              </div>

              <div className="space-y-1">
                {menuItems.map((item) => (
                  <button key={item.label} onClick={() => setActiveSection(item.section)} className="w-full flex items-center gap-3 p-4 rounded-xl hover:bg-muted/50 transition-colors">
                    <item.icon size={20} className="text-muted-foreground" />
                    <span className="flex-1 text-left text-sm font-medium text-foreground">{item.label}</span>
                    <ChevronRight size={16} className="text-muted-foreground" />
                  </button>
                ))}
              </div>


              <button onClick={handleLogout} className="w-full flex items-center gap-3 p-4 rounded-xl text-destructive hover:bg-destructive/5 transition-colors">
                <LogOut size={20} />
                <span className="text-sm font-medium">{t('logout')}</span>
              </button>

              <div className="text-center pt-4 space-y-2">
                <img src={windLogo} alt="WinD" className="w-8 h-8 mx-auto mb-1 object-contain opacity-40" />
                <p className="text-xs text-muted-foreground">{t('version')}</p>
                <div className="flex justify-center gap-4 text-xs text-muted-foreground">
                  <button onClick={() => navigate('/terms')} className="hover:text-foreground">{t('terms_conditions')}</button>
                  <span>•</span>
                  <button onClick={() => navigate('/privacy')} className="hover:text-foreground">{t('privacy_policy')}</button>
                </div>
                <button onClick={() => navigate('/delete-account')} className="text-xs text-destructive hover:text-destructive/80">{t('delete_account')}</button>
              </div>
            </motion.div>
          )}

          {activeSection === "personal" && (
            <motion.div key="personal" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className="space-y-3">
              {personalFields.map((item) => (
                <button
                  key={item.label}
                  onClick={() => item.field ? openEdit(item.field, item.value) : undefined}
                  className={`w-full bg-card border border-border rounded-xl p-4 flex items-center gap-3 text-left ${item.field ? "hover:border-primary/30" : "opacity-70"} transition-colors`}
                  disabled={!item.field}
                >
                  <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                    <item.icon size={18} />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-foreground">{item.label}</p>
                    <p className="text-xs text-muted-foreground">{item.value || (language === "fr" ? "Non renseigné" : "Not set")}</p>
                  </div>
                  {item.field && <ChevronRight size={16} className="text-muted-foreground" />}
                </button>
              ))}

              {/* Document upload for NINEA/RCCM */}
              {(isEnterprise || isAgent) && (
                <div className="space-y-2 mt-2">
                  <p className="text-xs font-semibold text-foreground uppercase tracking-wide">
                    {language === "fr" ? "Documents légaux" : "Legal documents"}
                  </p>
                  {["ninea", "rccm"].map((docType) => (
                    <div key={docType} className="bg-card border border-border rounded-xl p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-medium text-foreground">{docType.toUpperCase()}</p>
                        <label className="px-3 py-1.5 rounded-lg bg-primary/10 text-primary text-xs font-semibold cursor-pointer hover:bg-primary/20 transition-colors">
                          <Upload size={12} className="inline mr-1" />
                          {language === "fr" ? "Télécharger" : "Upload"}
                          <input type="file" accept=".pdf,.jpg,.jpeg,.png" className="hidden" onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file || !user) return;
                            const filePath = `${user.id}/${docType}_${Date.now()}_${file.name}`;
                            const { error: uploadErr } = await supabase.storage.from("documents").upload(filePath, file);
                            if (uploadErr) { toast.error(uploadErr.message); return; }
                            await supabase.from("profiles").update({ [`${docType}_number`]: `uploaded:${filePath}` }).eq("id", user.id);
                            toast.success(`${docType.toUpperCase()} ${language === "fr" ? "téléchargé" : "uploaded"}`);
                            setProfile(prev => prev ? { ...prev, [`${docType}_number`]: `uploaded:${filePath}` } as ProfileData : prev);
                          }} />
                        </label>
                      </div>
                      {profile?.[`${docType}_number` as keyof ProfileData] && (
                        <p className="text-[10px] text-muted-foreground flex items-center gap-1">
                          <CheckCircle2 size={10} className="text-green-500" />
                          {String(profile[`${docType}_number` as keyof ProfileData]).startsWith("uploaded:")
                            ? (language === "fr" ? "Document téléchargé" : "Document uploaded")
                            : String(profile[`${docType}_number` as keyof ProfileData])}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}

              <div className="bg-card border border-border rounded-xl p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                  <Shield size={18} />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-foreground">{t('kyc_status')}</p>
                  <p className="text-xs text-muted-foreground">{profile?.is_verified ? t('verified') : t('not_verified')}</p>
                </div>
                <div className={`px-2.5 py-1 rounded-full text-xs font-medium ${profile?.is_verified ? 'bg-green-500/10 text-green-500' : 'bg-destructive/10 text-destructive'}`}>
                  {profile?.is_verified ? '✓' : '!'}
                </div>
              </div>
            </motion.div>
          )}

          {activeSection === "edit" && (
            <motion.div key="edit" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className="space-y-4">
              <div className="bg-card border border-border rounded-xl p-5 space-y-4">
                <label className="text-sm font-medium text-foreground block">{fieldLabels[editField]}</label>
                {editField === "legal_structure" ? (
                  <select
                    value={editValue}
                    onChange={e => setEditValue(e.target.value)}
                    className="w-full px-4 py-3.5 rounded-xl bg-muted text-foreground outline-none focus:ring-2 focus:ring-primary text-sm"
                  >
                    <option value="">{language === "fr" ? "Sélectionner..." : "Select..."}</option>
                    <option value="SARL">SARL - {language === "fr" ? "Société à responsabilité limitée" : "Limited Liability Company"}</option>
                    <option value="SA">SA - {language === "fr" ? "Société anonyme" : "Public Limited Company"}</option>
                    <option value="SAS">SAS - {language === "fr" ? "Société par actions simplifiée" : "Simplified Joint-Stock Company"}</option>
                    <option value="EI">EI - {language === "fr" ? "Entreprise individuelle" : "Sole Proprietorship"}</option>
                    <option value="GIE">GIE - {language === "fr" ? "Groupement d'intérêt économique" : "Economic Interest Grouping"}</option>
                    <option value="SUARL">SUARL - {language === "fr" ? "Société unipersonnelle à responsabilité limitée" : "Single-Member LLC"}</option>
                  </select>
                ) : (
                  <input
                    type="text"
                    value={editValue}
                    onChange={e => setEditValue(e.target.value)}
                    placeholder={fieldLabels[editField]}
                    className="w-full px-4 py-3.5 rounded-xl bg-muted text-foreground outline-none focus:ring-2 focus:ring-primary text-sm"
                    autoFocus
                  />
                )}
                <button
                  onClick={saveField}
                  disabled={saving}
                  className="w-full py-3.5 rounded-xl gradient-primary text-primary-foreground font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {saving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
                  {saving ? (language === "fr" ? "Enregistrement..." : "Saving...") : (language === "fr" ? "Enregistrer" : "Save")}
                </button>
              </div>
            </motion.div>
          )}

          {activeSection === "security" && (
            <motion.div key="security" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-3">
              {/* Change PIN */}
              <button onClick={() => setActiveSection("change-pin")} className="w-full flex items-center gap-4 p-4 rounded-xl bg-card border border-border hover:border-primary/30 transition-colors">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary"><Lock size={18} /></div>
                <div className="flex-1 text-left">
                  <p className="text-sm font-medium text-foreground">{t('change_pin')}</p>
                  <p className="text-xs text-muted-foreground">{t('change_pin_desc')}</p>
                </div>
                <ChevronRight size={16} className="text-muted-foreground" />
              </button>

              {/* Biometrics toggle */}
              <div className="flex items-center gap-4 p-4 rounded-xl bg-card border border-border">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary"><Fingerprint size={18} /></div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-foreground">{t('biometrics')}</p>
                  <p className="text-xs text-muted-foreground">{t('biometrics_desc')}</p>
                </div>
                <Switch checked={secSettings.biometrics} onCheckedChange={(v) => updateSecSetting("biometrics", v)} />
              </div>

              {/* 2FA toggle */}
              <div className="flex items-center gap-4 p-4 rounded-xl bg-card border border-border">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary"><Settings size={18} /></div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-foreground">{t('two_factor')}</p>
                  <p className="text-xs text-muted-foreground">{t('two_factor_desc')}</p>
                </div>
                <Switch checked={secSettings.twoFactor} onCheckedChange={(v) => updateSecSetting("twoFactor", v)} />
              </div>

              {/* Hide balance toggle */}
              <div className="flex items-center gap-4 p-4 rounded-xl bg-card border border-border">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary"><Eye size={18} /></div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-foreground">{t('hide_balance')}</p>
                  <p className="text-xs text-muted-foreground">{t('hide_balance_desc')}</p>
                </div>
                <Switch checked={secSettings.hideBalance} onCheckedChange={(v) => updateSecSetting("hideBalance", v)} />
              </div>

              {/* Auto-lock */}
              <button onClick={() => setActiveSection("auto-lock")} className="w-full flex items-center gap-4 p-4 rounded-xl bg-card border border-border hover:border-primary/30 transition-colors">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary"><Timer size={18} /></div>
                <div className="flex-1 text-left">
                  <p className="text-sm font-medium text-foreground">{t('auto_lock')}</p>
                  <p className="text-xs text-muted-foreground">
                    {secSettings.autoLock
                      ? (language === "fr" ? `Après ${secSettings.autoLockMinutes} min d'inactivité` : `After ${secSettings.autoLockMinutes} min of inactivity`)
                      : (language === "fr" ? "Désactivé" : "Disabled")}
                  </p>
                </div>
                <ChevronRight size={16} className="text-muted-foreground" />
              </button>
            </motion.div>
          )}

          {activeSection === "change-pin" && (
            <motion.div key="change-pin" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className="space-y-4">
              <div className="bg-card border border-border rounded-xl p-5 space-y-4">
                <div>
                  <label className="text-sm font-medium text-foreground block mb-1.5">
                    {language === "fr" ? "Code actuel" : "Current PIN"}
                  </label>
                  <input
                    type="password"
                    maxLength={4}
                    inputMode="numeric"
                    value={currentPin}
                    onChange={e => setCurrentPin(e.target.value.replace(/\D/g, ""))}
                    placeholder="••••"
                    className="w-full px-4 py-3.5 rounded-xl bg-muted text-foreground outline-none focus:ring-2 focus:ring-primary text-sm text-center tracking-[0.5em] font-mono"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground block mb-1.5">
                    {language === "fr" ? "Nouveau code" : "New PIN"}
                  </label>
                  <input
                    type="password"
                    maxLength={4}
                    inputMode="numeric"
                    value={newPin}
                    onChange={e => setNewPin(e.target.value.replace(/\D/g, ""))}
                    placeholder="••••"
                    className="w-full px-4 py-3.5 rounded-xl bg-muted text-foreground outline-none focus:ring-2 focus:ring-primary text-sm text-center tracking-[0.5em] font-mono"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground block mb-1.5">
                    {language === "fr" ? "Confirmer le code" : "Confirm PIN"}
                  </label>
                  <input
                    type="password"
                    maxLength={4}
                    inputMode="numeric"
                    value={confirmPin}
                    onChange={e => setConfirmPin(e.target.value.replace(/\D/g, ""))}
                    placeholder="••••"
                    className="w-full px-4 py-3.5 rounded-xl bg-muted text-foreground outline-none focus:ring-2 focus:ring-primary text-sm text-center tracking-[0.5em] font-mono"
                  />
                </div>
                <button
                  onClick={handlePinChange}
                  disabled={currentPin.length !== 4 || newPin.length !== 4 || confirmPin.length !== 4}
                  className="w-full py-3.5 rounded-xl gradient-primary text-primary-foreground font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <Check size={16} />
                  {language === "fr" ? "Changer le code" : "Change PIN"}
                </button>
              </div>
            </motion.div>
          )}

          {activeSection === "auto-lock" && (
            <motion.div key="auto-lock" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className="space-y-4">
              <div className="bg-card border border-border rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-foreground">{language === "fr" ? "Activer le verrouillage" : "Enable auto-lock"}</p>
                    <p className="text-xs text-muted-foreground">{language === "fr" ? "Verrouiller après inactivité" : "Lock after inactivity"}</p>
                  </div>
                  <Switch checked={secSettings.autoLock} onCheckedChange={(v) => updateSecSetting("autoLock", v)} />
                </div>

                {secSettings.autoLock && (
                  <div className="space-y-2">
                    <p className="text-sm font-medium text-foreground">{language === "fr" ? "Durée d'inactivité" : "Inactivity duration"}</p>
                    <div className="grid grid-cols-3 gap-2">
                      {autoLockOptions.map(min => (
                        <button
                          key={min}
                          onClick={() => updateSecSetting("autoLockMinutes", min)}
                          className={`py-3 rounded-xl text-sm font-semibold transition-all ${
                            secSettings.autoLockMinutes === min
                              ? "gradient-primary text-primary-foreground"
                              : "bg-muted text-foreground hover:bg-muted/70"
                          }`}
                        >
                          {min} min
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {activeSection === "devices" && (
            <motion.div key="devices" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-3">
              {devices.map((d) => (
                <div key={d.name} className="flex items-center gap-4 p-4 rounded-xl bg-card border border-border">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${d.current ? "bg-success/10 text-success" : "bg-muted text-muted-foreground"}`}><Smartphone size={18} /></div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-foreground">{d.name}</p>
                      {d.current && <span className="text-[10px] px-2 py-0.5 rounded-full bg-success/10 text-success font-medium">{t('current_device')}</span>}
                    </div>
                    <p className="text-xs text-muted-foreground">{d.os} · {d.lastSeen}</p>
                  </div>
                  {!d.current && (
                    <div className="flex gap-2">
                      <button className="text-xs text-muted-foreground hover:text-foreground font-medium">{t('block')}</button>
                      <button className="text-xs text-destructive font-medium">{t('remove')}</button>
                    </div>
                  )}
                </div>
              ))}
            </motion.div>
          )}

          {activeSection === "notifications" && (
            <motion.div key="notif" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-4">
              <div className="bg-card border border-border rounded-xl p-4 space-y-4">
                <h3 className="font-semibold text-foreground">{t('transaction_alerts')}</h3>
                {[
                  { key: "push", label: t('push_notifications'), desc: "Notifications instantanées" },
                  { key: "sms", label: t('sms_notifications'), desc: "SMS pour transactions importantes" },
                  { key: "email", label: t('email_notifications'), desc: "Récapitulatifs par email" },
                ].map(item => (
                  <div key={item.key} className="flex items-center justify-between">
                    <div><p className="text-sm text-foreground">{item.label}</p><p className="text-xs text-muted-foreground">{item.desc}</p></div>
                    <Switch checked={(notifications as any)[item.key]} onCheckedChange={(v) => setNotifications(prev => ({ ...prev, [item.key]: v }))} />
                  </div>
                ))}
              </div>
              <div className="bg-card border border-border rounded-xl p-4 space-y-4">
                <h3 className="font-semibold text-foreground">Préférences</h3>
                {[
                  { key: "promotions", label: t('promo_offers'), desc: "Offres et promotions" },
                  { key: "security", label: t('security_alerts'), desc: "Alertes de sécurité importantes" },
                ].map(item => (
                  <div key={item.key} className="flex items-center justify-between">
                    <div><p className="text-sm text-foreground">{item.label}</p><p className="text-xs text-muted-foreground">{item.desc}</p></div>
                    <Switch checked={(notifications as any)[item.key]} onCheckedChange={(v) => setNotifications(prev => ({ ...prev, [item.key]: v }))} />
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default ProfilePage;
