import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft, Bell, BellOff, BellRing, Volume2, VolumeX,
  Calendar, Clock, PiggyBank, Wallet, Shield, Gift, Check, Loader2
} from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { useNotificationStore } from "@/stores/notificationStore";
import { toast } from "sonner";

const SETTINGS_KEY = "wind_notification_settings";

interface NotificationSettings {
  pushEnabled: boolean;
  soundEnabled: boolean;
  transferAlerts: boolean;
  vaultReminders: boolean;
  weeklyReminder: boolean;
  weeklyReminderDay: number; // 0=Sun, 1=Mon, etc.
  weeklyReminderTime: string;
  securityAlerts: boolean;
  promoAlerts: boolean;
}

const defaultSettings: NotificationSettings = {
  pushEnabled: true,
  soundEnabled: true,
  transferAlerts: true,
  vaultReminders: true,
  weeklyReminder: true,
  weeklyReminderDay: 1, // Monday
  weeklyReminderTime: "09:00",
  securityAlerts: true,
  promoAlerts: false,
};

const loadSettings = (): NotificationSettings => {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    return raw ? { ...defaultSettings, ...JSON.parse(raw) } : defaultSettings;
  } catch {
    return defaultSettings;
  }
};

const saveSettings = (settings: NotificationSettings) => {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
};

const DAYS = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];

const NotificationSettingsPage = () => {
  const navigate = useNavigate();
  const { pushEnabled, requestPushPermission } = useNotificationStore();
  const [settings, setSettings] = useState<NotificationSettings>(loadSettings);
  const [requesting, setRequesting] = useState(false);

  useEffect(() => {
    setSettings((s) => ({ ...s, pushEnabled }));
  }, [pushEnabled]);

  const updateSetting = <K extends keyof NotificationSettings>(
    key: K,
    value: NotificationSettings[K]
  ) => {
    const updated = { ...settings, [key]: value };
    setSettings(updated);
    saveSettings(updated);
    toast.success("Paramètre enregistré");
  };

  const handleRequestPush = async () => {
    setRequesting(true);
    const granted = await requestPushPermission();
    setRequesting(false);
    if (granted) {
      updateSetting("pushEnabled", true);
      toast.success("Notifications push activées !");
    } else {
      toast.error("Permission refusée. Activez les notifications dans les paramètres du navigateur.");
    }
  };

  const testNotification = () => {
    if ("Notification" in window && Notification.permission === "granted") {
      new Notification("Test WinD 🔔", {
        body: "Les notifications fonctionnent correctement !",
        icon: "/pwa-192x192.png",
      });
      toast.success("Notification de test envoyée");
    } else {
      toast.error("Les notifications push ne sont pas activées");
    }
  };

  return (
    <div className="min-h-screen bg-background max-w-md mx-auto pb-8">
      <motion.header
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center gap-3 px-5 pt-6 pb-4 sticky top-0 bg-background/80 backdrop-blur-lg z-40"
      >
        <button
          onClick={() => navigate(-1)}
          className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center active:scale-95 transition-transform"
        >
          <ArrowLeft size={18} className="text-foreground" />
        </button>
        <h1 className="text-lg font-heading font-bold text-foreground">
          Paramètres de notifications
        </h1>
      </motion.header>

      <div className="px-5 space-y-6">
        {/* Push Notifications Master Toggle */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-5 rounded-2xl bg-card border border-border"
        >
          <div className="flex items-center gap-4 mb-4">
            <div
              className={`w-14 h-14 rounded-2xl flex items-center justify-center ${
                settings.pushEnabled
                  ? "gradient-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              {settings.pushEnabled ? <BellRing size={24} /> : <BellOff size={24} />}
            </div>
            <div className="flex-1">
              <h2 className="font-heading font-bold text-foreground">
                Notifications push
              </h2>
              <p className="text-sm text-muted-foreground">
                {settings.pushEnabled ? "Activées" : "Désactivées"}
              </p>
            </div>
            {!pushEnabled ? (
              <button
                onClick={handleRequestPush}
                disabled={requesting}
                className="px-4 py-2 rounded-xl gradient-primary text-primary-foreground text-sm font-medium flex items-center gap-2"
              >
                {requesting ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Bell size={14} />
                )}
                Activer
              </button>
            ) : (
              <Switch
                checked={settings.pushEnabled}
                onCheckedChange={(v) => updateSetting("pushEnabled", v)}
              />
            )}
          </div>

          {settings.pushEnabled && (
            <button
              onClick={testNotification}
              className="w-full py-2.5 rounded-xl bg-primary/10 text-primary text-sm font-medium flex items-center justify-center gap-2 active:scale-95 transition-transform"
            >
              <Bell size={14} />
              Tester une notification
            </button>
          )}
        </motion.div>

        {/* Sound */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="p-4 rounded-xl bg-card border border-border flex items-center gap-4"
        >
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
            {settings.soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium text-foreground">Son des notifications</p>
            <p className="text-xs text-muted-foreground">Jouer un son à chaque alerte</p>
          </div>
          <Switch
            checked={settings.soundEnabled}
            onCheckedChange={(v) => updateSetting("soundEnabled", v)}
          />
        </motion.div>

        {/* Alert Types */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="rounded-xl bg-card border border-border overflow-hidden"
        >
          <div className="p-4 border-b border-border">
            <h3 className="font-heading font-semibold text-foreground">Types d'alertes</h3>
          </div>

          {[
            {
              key: "transferAlerts" as const,
              icon: Wallet,
              label: "Transferts",
              desc: "Alertes pour les envois et réceptions",
            },
            {
              key: "vaultReminders" as const,
              icon: PiggyBank,
              label: "Coffres",
              desc: "Maturité des coffres et rappels",
            },
            {
              key: "securityAlerts" as const,
              icon: Shield,
              label: "Sécurité",
              desc: "Connexions et alertes de sécurité",
            },
            {
              key: "promoAlerts" as const,
              icon: Gift,
              label: "Promotions",
              desc: "Offres et cashback disponibles",
            },
          ].map((item, i) => (
            <div
              key={item.key}
              className={`p-4 flex items-center gap-4 ${i > 0 ? "border-t border-border" : ""}`}
            >
              <div className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center text-muted-foreground">
                <item.icon size={18} />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-foreground">{item.label}</p>
                <p className="text-xs text-muted-foreground">{item.desc}</p>
              </div>
              <Switch
                checked={settings[item.key]}
                onCheckedChange={(v) => updateSetting(item.key, v)}
              />
            </div>
          ))}
        </motion.div>

        {/* Weekly Savings Reminder */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="rounded-xl bg-card border border-border overflow-hidden"
        >
          <div className="p-4 border-b border-border flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center text-primary-foreground">
                <Calendar size={18} />
              </div>
              <div>
                <h3 className="font-heading font-semibold text-foreground">
                  Rappel d'épargne hebdomadaire
                </h3>
                <p className="text-xs text-muted-foreground">
                  Un rappel pour épargner régulièrement
                </p>
              </div>
            </div>
            <Switch
              checked={settings.weeklyReminder}
              onCheckedChange={(v) => updateSetting("weeklyReminder", v)}
            />
          </div>

          {settings.weeklyReminder && (
            <div className="p-4 space-y-4">
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-2 block">
                  Jour de rappel
                </label>
                <div className="flex flex-wrap gap-2">
                  {DAYS.map((day, i) => (
                    <button
                      key={day}
                      onClick={() => updateSetting("weeklyReminderDay", i)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                        settings.weeklyReminderDay === i
                          ? "gradient-primary text-primary-foreground"
                          : "bg-muted text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {day.slice(0, 3)}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-muted-foreground mb-2 block">
                  Heure de rappel
                </label>
                <div className="flex items-center gap-2">
                  <Clock size={16} className="text-muted-foreground" />
                  <input
                    type="time"
                    value={settings.weeklyReminderTime}
                    onChange={(e) => updateSetting("weeklyReminderTime", e.target.value)}
                    className="px-3 py-2 rounded-xl bg-muted text-foreground text-sm outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 p-3 rounded-xl bg-success/10 text-success text-sm">
                <Check size={16} />
                <span>
                  Rappel chaque {DAYS[settings.weeklyReminderDay]} à{" "}
                  {settings.weeklyReminderTime}
                </span>
              </div>
            </div>
          )}
        </motion.div>

        {/* Info */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="text-xs text-muted-foreground text-center px-4"
        >
          Les notifications push nécessitent votre autorisation. Vous pouvez les désactiver
          à tout moment dans les paramètres de votre navigateur.
        </motion.p>
      </div>
    </div>
  );
};

export default NotificationSettingsPage;
