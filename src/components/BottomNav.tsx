import { Home, Search, TrendingUp, User } from "lucide-react";
import { motion } from "framer-motion";
import { useNavigate, useLocation } from "react-router-dom";
import { useLanguageStore } from "@/stores/languageStore";
import { useAuth } from "@/hooks/useAuth";

const BottomNav = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { language } = useLanguageStore();
  const { accountType } = useAuth();

  const homePath = accountType === "agent"
    ? "/agent-dashboard"
    : accountType === "enterprise"
      ? "/supermarket-dashboard"
      : "/";

  const navItems = [
    { icon: Home, label: language === "fr" ? "Accueil" : "Home", path: homePath },
    { icon: Search, label: language === "fr" ? "Recherche" : "Search", path: "/search" },
    { icon: TrendingUp, label: language === "fr" ? "Bourse" : "Market", path: "/bourse" },
    { icon: User, label: language === "fr" ? "Profil" : "Profile", path: "/profile" },
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50">
      <div className="max-w-md mx-auto px-4 pb-1">
        <div className="glass-card rounded-2xl px-2 py-1.5 flex items-center justify-around shadow-2xl shadow-black/5">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <motion.button
                key={item.path}
                whileTap={{ scale: 0.9 }}
                onClick={() => navigate(item.path)}
                className={`flex flex-col items-center gap-0.5 py-2 px-4 rounded-xl relative transition-colors ${
                  isActive ? "text-primary" : "text-muted-foreground"
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="nav-bg"
                    className="absolute inset-0 bg-primary/8 rounded-xl"
                    transition={{ type: "spring", stiffness: 400, damping: 30 }}
                  />
                )}
                <item.icon size={20} className="relative z-10" />
                <span className="text-[10px] font-semibold relative z-10">{item.label}</span>
              </motion.button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default BottomNav;
