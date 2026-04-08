import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import BalanceCard from "@/components/BalanceCard";
import ServiceGrid from "@/components/ServiceGrid";
import TransactionList from "@/components/TransactionList";
import BottomNav from "@/components/BottomNav";
import AnnouncementBanner from "@/components/AnnouncementBanner";
import CurrencyRates from "@/components/CurrencyRates";
import AccountStats from "@/components/AccountStats";
import AgencyLocator from "@/components/AgencyLocator";
import { Bell, BarChart3, MapPin, Settings } from "lucide-react";
import { useLanguageStore } from "@/stores/languageStore";
import ThemeToggle from "@/components/ThemeToggle";
import { useNotificationStore } from "@/stores/notificationStore";
import { useAuth } from "@/hooks/useAuth";
import { useRealtimeNotifications } from "@/hooks/useRealtimeNotifications";
import { useVaultMaturityCheck } from "@/hooks/useVaultMaturityCheck";
import { useWeeklyReminder } from "@/hooks/useWeeklyReminder";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

const Index = () => {
  const navigate = useNavigate();
  const unreadCount = useNotificationStore((s) => s.unreadCount);
  const { user } = useAuth();
  useRealtimeNotifications();
  useVaultMaturityCheck();
  useWeeklyReminder();
  const [profile, setProfile] = useState<{ full_name: string } | null>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [showStats, setShowStats] = useState(false);
  const [showGPS, setShowGPS] = useState(false);

  useEffect(() => {
    if (!user) return;
    supabase.from("profiles").select("full_name").eq("id", user.id).single()
      .then(({ data }) => { if (data) setProfile(data); });
    supabase.from("transactions").select("*").eq("user_id", user.id).order("created_at", { ascending: false })
      .then(({ data }) => { if (data) setTransactions(data); });
  }, [user]);

  const { language } = useLanguageStore();
  const displayName = profile?.full_name || user?.user_metadata?.full_name || (language === "fr" ? "Utilisateur" : "User");
  const hour = new Date().getHours();
  const greeting = hour >= 18 || hour < 5
    ? (language === "fr" ? "Bonsoir" : "Good evening")
    : (language === "fr" ? "Bonjour" : "Good morning");

  return (
    <div className="min-h-screen bg-background max-w-md mx-auto relative pb-28">
      {/* Premium Header Band */}
      <motion.header
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="gradient-primary px-5 pt-7 pb-5 rounded-b-[1.5rem]"
        style={{ boxShadow: '0 4px 20px -4px hsl(220 80% 50% / 0.25)' }}
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[11px] text-primary-foreground/60 font-medium">{greeting} 👋</p>
            <h1 className="text-lg font-heading font-bold text-primary-foreground tracking-tight">{displayName}</h1>
          </div>
          <div className="flex items-center gap-1">
            <ThemeToggle />
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={() => setShowGPS(true)}
              className="w-8 h-8 rounded-xl bg-white/[0.12] flex items-center justify-center transition-colors hover:bg-white/[0.2]"
            >
              <MapPin size={14} className="text-primary-foreground/70" />
            </motion.button>
            <motion.button 
              whileTap={{ scale: 0.9 }}
              onClick={() => setShowStats(!showStats)} 
              className="w-8 h-8 rounded-xl bg-white/[0.12] flex items-center justify-center transition-colors hover:bg-white/[0.2]"
            >
              <BarChart3 size={14} className={showStats ? "text-primary-foreground" : "text-primary-foreground/70"} />
            </motion.button>
            <motion.button 
              whileTap={{ scale: 0.9 }}
              onClick={() => navigate("/notifications")} 
              className="w-8 h-8 rounded-xl bg-white/[0.12] flex items-center justify-center relative hover:bg-white/[0.2] transition-colors"
            >
              <Bell size={14} className="text-primary-foreground/70" />
              {unreadCount > 0 && (
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute -top-0.5 -right-0.5 min-w-[14px] h-[14px] px-0.5 rounded-full bg-destructive text-destructive-foreground text-[8px] font-bold flex items-center justify-center"
                >
                  {unreadCount}
                </motion.span>
              )}
            </motion.button>
            <motion.button 
              whileTap={{ scale: 0.9 }}
              onClick={() => navigate("/profile")} 
              className="w-8 h-8 rounded-xl bg-white/[0.12] flex items-center justify-center hover:bg-white/[0.2] transition-colors"
            >
              <Settings size={14} className="text-primary-foreground/70" />
            </motion.button>
          </div>
        </div>
      </motion.header>

      <div className="px-5 space-y-5 -mt-3">
        <BalanceCard />
        <AnnouncementBanner onGPSClick={() => setShowGPS(true)} />
        <ServiceGrid />
        <CurrencyRates />
        {showStats && <AccountStats transactions={transactions} />}
        <TransactionList />
      </div>
      <AgencyLocator isOpen={showGPS} onClose={() => setShowGPS(false)} />
      <BottomNav />
    </div>
  );
};

export default Index;
