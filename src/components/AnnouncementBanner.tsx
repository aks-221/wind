import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useLanguageStore } from "@/stores/languageStore";
import { ChevronRight, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface Announcement {
  id: string;
  emoji: string;
  title: string;
  title_en: string;
  description: string;
  description_en: string;
  link: string;
  type: string;
}

const typeColors: Record<string, string> = {
  promo: "from-primary/10 to-primary/5 border-primary/20",
  news: "from-secondary/10 to-secondary/5 border-secondary/20",
  alert: "from-destructive/10 to-destructive/5 border-destructive/20",
};

interface Props {
  onGPSClick?: () => void;
}

const AnnouncementBanner = ({ onGPSClick }: Props) => {
  const navigate = useNavigate();
  const { language } = useLanguageStore();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [current, setCurrent] = useState(0);
  const [dismissed, setDismissed] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const load = async () => {
      const { data } = await supabase
        .from("announcements")
        .select("id, emoji, title, title_en, description, description_en, link, type")
        .eq("is_active", true)
        .order("sort_order", { ascending: true });
      if (data && data.length > 0) {
        setAnnouncements(data);
      }
      setLoaded(true);
    };
    load();
  }, []);

  const visible = announcements.filter((a) => !dismissed.includes(a.id));

  useEffect(() => {
    if (visible.length <= 1) return;
    const interval = setInterval(() => {
      setCurrent((prev) => (prev + 1) % visible.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [visible.length]);

  if (!loaded || visible.length === 0) return null;

  const item = visible[current % visible.length];

  const handleClick = () => {
    if (item.link === "#gps") {
      onGPSClick?.();
    } else {
      navigate(item.link);
    }
  };

  return (
    <div className="relative">
      <AnimatePresence mode="wait">
        <motion.button
          key={item.id}
          initial={{ opacity: 0, x: 40, scale: 0.95 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          exit={{ opacity: 0, x: -40, scale: 0.95 }}
          transition={{ duration: 0.4, ease: [0.4, 0, 0.2, 1] }}
          onClick={handleClick}
          className={`w-full flex items-center gap-3 p-4 rounded-2xl bg-gradient-to-r ${typeColors[item.type] || typeColors.promo} border text-left transition-all hover:scale-[1.01]`}
        >
          <div className="w-10 h-10 rounded-xl bg-background/80 flex items-center justify-center text-xl shrink-0">
            {item.emoji}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-foreground truncate">
              {language === "fr" ? item.title : item.title_en}
            </p>
            <p className="text-xs text-muted-foreground truncate">
              {language === "fr" ? item.description : item.description_en}
            </p>
          </div>
          <ChevronRight size={16} className="text-muted-foreground shrink-0" />
        </motion.button>
      </AnimatePresence>

      <button
        onClick={(e) => {
          e.stopPropagation();
          setDismissed((prev) => [...prev, item.id]);
        }}
        className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-muted border border-border flex items-center justify-center"
      >
        <X size={10} className="text-muted-foreground" />
      </button>

      {visible.length > 1 && (
        <div className="flex justify-center gap-1 mt-2">
          {visible.map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrent(i)}
              className={`w-1.5 h-1.5 rounded-full transition-all ${i === current % visible.length ? "bg-primary w-4" : "bg-muted-foreground/30"}`}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default AnnouncementBanner;
