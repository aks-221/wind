import { motion } from "framer-motion";
import { ArrowLeft, Bell, Send, CreditCard, Gift, Shield, Lock, Bus, BellRing, Settings } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useNotificationStore } from "@/stores/notificationStore";
import type { LucideIcon } from "lucide-react";

const iconForType: Record<string, LucideIcon> = {
  transfer: Send,
  security: Shield,
  promo: Gift,
  payment: CreditCard,
  system: Bell,
  vault: Lock,
  transport: Bus,
};

const colorForType: Record<string, string> = {
  transfer: "bg-primary/10 text-primary",
  security: "bg-success/10 text-success",
  promo: "bg-secondary/20 text-gold-dark",
  payment: "bg-destructive/10 text-destructive",
  system: "bg-muted text-muted-foreground",
  vault: "bg-accent text-accent-foreground",
  transport: "bg-primary/10 text-primary",
};

const NotificationsPage = () => {
  const navigate = useNavigate();
  const { notifications, markAllRead, markRead, unreadCount, pushEnabled, requestPushPermission } = useNotificationStore();

  return (
    <div className="min-h-screen bg-background max-w-md mx-auto">
      <div className="flex items-center justify-between px-5 pt-6 pb-4 sticky top-0 bg-background/80 backdrop-blur-lg z-40">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center active:scale-95 transition-transform">
            <ArrowLeft size={18} className="text-foreground" />
          </button>
          <h1 className="text-lg font-heading font-bold text-foreground">Notifications</h1>
          {unreadCount > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-destructive text-destructive-foreground text-xs font-bold">
              {unreadCount}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <button onClick={markAllRead} className="text-sm text-primary font-medium">Tout lire</button>
          )}
          <button
            onClick={() => navigate("/notification-settings")}
            className="w-9 h-9 rounded-xl bg-muted flex items-center justify-center active:scale-95 transition-transform"
          >
            <Settings size={16} className="text-muted-foreground" />
          </button>
        </div>
      </div>

      {!pushEnabled && (
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mx-5 mb-4 p-4 rounded-xl bg-primary/10 border border-primary/20">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center">
              <BellRing size={18} className="text-primary" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-foreground">Activer les notifications push</p>
              <p className="text-xs text-muted-foreground">Recevez vos alertes en temps réel</p>
            </div>
            <button onClick={requestPushPermission} className="px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold">
              Activer
            </button>
          </div>
        </motion.div>
      )}

      <div className="px-5 pb-8 space-y-2">
        {notifications.map((n, i) => {
          const Icon = iconForType[n.type] || Bell;
          const color = colorForType[n.type] || "bg-muted text-muted-foreground";
          return (
            <motion.div
              key={n.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.03 }}
              onClick={() => markRead(n.id)}
              className={`flex items-start gap-3 p-4 rounded-xl transition-colors cursor-pointer ${
                !n.read ? "bg-accent/50" : "hover:bg-muted/50"
              }`}
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${color}`}>
                <Icon size={18} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium text-foreground">{n.title}</p>
                  {!n.read && (
                    <motion.span
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="w-2 h-2 rounded-full bg-primary flex-shrink-0"
                    />
                  )}
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">{n.desc}</p>
                <p className="text-[10px] text-muted-foreground/60 mt-1">{n.time}</p>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};

export default NotificationsPage;
