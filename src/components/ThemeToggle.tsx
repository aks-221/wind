import { Moon, Sun } from "lucide-react";
import { motion } from "framer-motion";
import { useThemeStore } from "@/stores/themeStore";

const ThemeToggle = () => {
  const { isDark, toggle } = useThemeStore();

  return (
    <motion.button
      whileTap={{ scale: 0.9 }}
      onClick={toggle}
      className="w-8 h-8 rounded-xl bg-white/[0.12] flex items-center justify-center transition-colors hover:bg-white/[0.2]"
      title={isDark ? "Light mode" : "Dark mode"}
    >
      {isDark ? (
        <Sun size={14} className="text-primary-foreground/70" />
      ) : (
        <Moon size={14} className="text-primary-foreground/70" />
      )}
    </motion.button>
  );
};

export default ThemeToggle;
