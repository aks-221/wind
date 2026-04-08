import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect } from "react";

const promos = [
  { emoji: "🎁", title: "Bonus de bienvenue", desc: "Envoyez votre 1er transfert et gagnez 500 FCFA" },
  { emoji: "💰", title: "Cashback 5%", desc: "Sur tous vos paiements marchands ce mois" },
  { emoji: "🎉", title: "Parrainage", desc: "Invitez un ami et gagnez 1 000 FCFA chacun" },
  { emoji: "📱", title: "Airtime gratuit", desc: "Rechargez 5 000 F et recevez 500 F bonus" },
];

const PromoBanner = () => {
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrent((prev) => (prev + 1) % promos.length);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="relative overflow-hidden rounded-xl gradient-gold p-4">
      <AnimatePresence mode="wait">
        <motion.div
          key={current}
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -40 }}
          transition={{ duration: 0.3 }}
          className="flex items-center gap-3 text-secondary-foreground"
        >
          <span className="text-2xl">{promos[current].emoji}</span>
          <div>
            <p className="text-sm font-bold">{promos[current].title}</p>
            <p className="text-xs opacity-80">{promos[current].desc}</p>
          </div>
        </motion.div>
      </AnimatePresence>
      <div className="flex justify-center gap-1.5 mt-3">
        {promos.map((_, i) => (
          <button
            key={i}
            onClick={() => setCurrent(i)}
            className={`w-1.5 h-1.5 rounded-full transition-all ${i === current ? "bg-secondary-foreground w-4" : "bg-secondary-foreground/40"}`}
          />
        ))}
      </div>
    </div>
  );
};

export default PromoBanner;
