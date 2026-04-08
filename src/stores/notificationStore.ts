import { create } from "zustand";

export interface Notification {
  id: string;
  title: string;
  desc: string;
  time: string;
  read: boolean;
  type: "transfer" | "security" | "promo" | "payment" | "system" | "vault" | "transport";
}

interface NotificationSettings {
  pushEnabled: boolean;
  soundEnabled: boolean;
  transferAlerts: boolean;
  vaultReminders: boolean;
  weeklyReminder: boolean;
  weeklyReminderDay: number;
  weeklyReminderTime: string;
  securityAlerts: boolean;
  promoAlerts: boolean;
}

const SETTINGS_KEY = "wind_notification_settings";

const loadSettings = (): NotificationSettings => {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    return raw ? JSON.parse(raw) : {
      pushEnabled: true,
      soundEnabled: true,
      transferAlerts: true,
      vaultReminders: true,
      weeklyReminder: true,
      weeklyReminderDay: 1,
      weeklyReminderTime: "09:00",
      securityAlerts: true,
      promoAlerts: false,
    };
  } catch {
    return {
      pushEnabled: true,
      soundEnabled: true,
      transferAlerts: true,
      vaultReminders: true,
      weeklyReminder: true,
      weeklyReminderDay: 1,
      weeklyReminderTime: "09:00",
      securityAlerts: true,
      promoAlerts: false,
    };
  }
};

interface NotificationStore {
  notifications: Notification[];
  unreadCount: number;
  settings: NotificationSettings;
  pushEnabled: boolean;
  markAllRead: () => void;
  markRead: (id: string) => void;
  addNotification: (n: Omit<Notification, "id">) => void;
  requestPushPermission: () => Promise<boolean>;
  updateSettings: (settings: Partial<NotificationSettings>) => void;
}

const initialNotifications: Notification[] = [
  { id: "1", type: "transfer", title: "Transfert reçu", desc: "Fatou Sow vous a envoyé 50,000 FCFA", time: "Il y a 2h", read: false },
  { id: "2", type: "security", title: "Connexion détectée", desc: "Nouvel appareil connecté à votre compte", time: "Il y a 5h", read: false },
  { id: "3", type: "promo", title: "Bonus disponible", desc: "Vous avez gagné 500 FCFA de bonus", time: "Hier", read: false },
  { id: "4", type: "payment", title: "Paiement effectué", desc: "Supermarché Auchan — 12,500 FCFA", time: "Hier", read: true },
  { id: "5", type: "system", title: "Mise à jour", desc: "Nouvelle version de WinD disponible", time: "3 mars", read: true },
];

const playNotificationSound = () => {
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.value = 880;
    osc.type = "sine";
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.3);
  } catch {
    // Silent fail
  }
};

const sendBrowserNotification = (title: string, body: string, settings: NotificationSettings) => {
  if (!settings.pushEnabled) return;

  if (settings.soundEnabled) {
    playNotificationSound();
  }
  
  if ("Notification" in window && Notification.permission === "granted") {
    try {
      const notification = new Notification(title, {
        body,
        icon: "/pwa-192x192.png",
        badge: "/pwa-192x192.png",
        tag: `wind-${Date.now()}`,
        renotify: true,
        silent: !settings.soundEnabled,
        vibrate: [200, 100, 200],
      } as NotificationOptions);
      
      notification.onclick = () => {
        window.focus();
        notification.close();
      };
      
      setTimeout(() => notification.close(), 8000);
    } catch {
      // Silent fail
    }
  }
};

export const useNotificationStore = create<NotificationStore>((set, get) => ({
  notifications: initialNotifications,
  unreadCount: initialNotifications.filter(n => !n.read).length,
  settings: loadSettings(),
  pushEnabled: typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted",
  
  requestPushPermission: async () => {
    if (!("Notification" in window)) return false;
    const result = await Notification.requestPermission();
    const granted = result === "granted";
    set({ pushEnabled: granted });
    if (granted) {
      const settings = get().settings;
      set({ settings: { ...settings, pushEnabled: true } });
      localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...settings, pushEnabled: true }));
    }
    return granted;
  },

  updateSettings: (newSettings) => {
    const current = get().settings;
    const updated = { ...current, ...newSettings };
    set({ settings: updated });
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(updated));
  },

  markAllRead: () => set(state => ({
    notifications: state.notifications.map(n => ({ ...n, read: true })),
    unreadCount: 0,
  })),

  markRead: (id) => set(state => {
    const notifications = state.notifications.map(n => n.id === id ? { ...n, read: true } : n);
    return { notifications, unreadCount: notifications.filter(n => !n.read).length };
  }),

  addNotification: (n) => set(state => {
    const { settings } = state;
    
    const typeAllowed = (
      (n.type === "transfer" && settings.transferAlerts) ||
      (n.type === "vault" && settings.vaultReminders) ||
      (n.type === "security" && settings.securityAlerts) ||
      (n.type === "promo" && settings.promoAlerts) ||
      (n.type === "payment" && settings.transferAlerts) ||
      (n.type === "transport") ||
      (n.type === "system")
    );
    
    if (!typeAllowed) return state;
    
    const newNotif = { ...n, id: Date.now().toString() };
    const notifications = [newNotif, ...state.notifications];
    
    sendBrowserNotification(n.title, n.desc, settings);
    
    return { notifications, unreadCount: notifications.filter(nn => !nn.read).length };
  }),
}));

// Helper functions
export const notifyTransaction = (type: "sent" | "received", amount: number, name: string) => {
  const store = useNotificationStore.getState();
  const isSent = type === "sent";
  store.addNotification({
    type: "transfer",
    title: isSent ? "Transfert envoyé" : "Transfert reçu",
    desc: isSent 
      ? `${amount.toLocaleString("fr-FR")} FCFA envoyés à ${name}`
      : `${name} vous a envoyé ${amount.toLocaleString("fr-FR")} FCFA`,
    time: "À l'instant",
    read: false,
  });
};

export const notifyPayment = (merchant: string, amount: number) => {
  const store = useNotificationStore.getState();
  store.addNotification({
    type: "payment",
    title: "Paiement effectué",
    desc: `${merchant} — ${amount.toLocaleString("fr-FR")} FCFA`,
    time: "À l'instant",
    read: false,
  });
};

export const notifyVault = (category: string, amount: number) => {
  const store = useNotificationStore.getState();
  store.addNotification({
    type: "vault",
    title: "Épargne ajoutée",
    desc: `${amount.toLocaleString("fr-FR")} FCFA épargnés dans "${category}"`,
    time: "À l'instant",
    read: false,
  });
};

export const notifyTransport = (type: string, from: string, to: string, price: number) => {
  const store = useNotificationStore.getState();
  store.addNotification({
    type: "transport",
    title: `Billet ${type.toUpperCase()} acheté`,
    desc: `${from} → ${to} — ${price.toLocaleString("fr-FR")} FCFA`,
    time: "À l'instant",
    read: false,
  });
};

export const notifyVaultReminder = () => {
  const store = useNotificationStore.getState();
  store.addNotification({
    type: "vault",
    title: "Rappel d'épargne 🐷",
    desc: "N'oubliez pas d'épargner cette semaine ! Vos objectifs vous attendent.",
    time: "À l'instant",
    read: false,
  });
};
