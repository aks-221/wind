import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Wallet, Shield, Zap, Globe } from "lucide-react";

const slides = [
  {
    icon: Wallet,
    titleFr: "Bienvenue sur WinD",
    titleEn: "Welcome to WinD",
    descFr: "Votre portefeuille digital nouvelle génération. Envoyez, recevez et gérez votre argent en toute simplicité.",
    descEn: "Your next-gen digital wallet. Send, receive and manage your money with ease.",
    gradient: "from-primary to-blue-600",
    bg: "bg-primary/5",
  },
  {
    icon: Zap,
    titleFr: "Rapide & Intelligent",
    titleEn: "Fast & Smart",
    descFr: "Transferts instantanés, paiements de factures, recharges airtime et bien plus — tout au bout de vos doigts.",
    descEn: "Instant transfers, bill payments, airtime top-ups and more — all at your fingertips.",
    gradient: "from-amber-500 to-orange-500",
    bg: "bg-secondary/5",
  },
  {
    icon: Shield,
    titleFr: "Sécurisé & Fiable",
    titleEn: "Secure & Reliable",
    descFr: "Vos données et transactions sont protégées par un chiffrement de niveau bancaire. Votre sécurité est notre priorité.",
    descEn: "Your data and transactions are protected with bank-grade encryption. Your security is our priority.",
    gradient: "from-emerald-500 to-green-600",
    bg: "bg-success/5",
  },
  {
    icon: Globe,
    titleFr: "Crypto, Bourse & Plus",
    titleEn: "Crypto, Stocks & More",
    descFr: "Accédez aux marchés financiers, suivez la BRVM, achetez des cryptomonnaies et faites fructifier votre argent.",
    descEn: "Access financial markets, follow the BRVM, buy crypto and grow your money.",
    gradient: "from-violet-500 to-purple-600",
    bg: "bg-accent",
  },
];

const OnboardingPage = () => {
  const [current, setCurrent] = useState(0);
  const navigate = useNavigate();
  const lang = navigator.language.startsWith("fr") ? "fr" : "en";

  const finish = () => {
    localStorage.setItem("wind_onboarding_done", "true");
    navigate("/auth");
  };

  const next = () => {
    if (current < slides.length - 1) setCurrent(current + 1);
    else finish();
  };

  const slide = slides[current];

  return (
    <div className="min-h-screen bg-background max-w-md mx-auto flex flex-col relative overflow-hidden">
      {/* Skip */}
      <div className="flex justify-end px-6 pt-6">
        <button onClick={finish} className="text-xs text-muted-foreground font-medium px-3 py-1.5 rounded-full hover:bg-muted transition-colors">
          {lang === "fr" ? "Passer" : "Skip"}
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 flex flex-col items-center justify-center px-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={current}
            initial={{ opacity: 0, x: 60, scale: 0.95 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: -60, scale: 0.95 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col items-center text-center"
          >
            {/* Icon */}
            <motion.div
              initial={{ scale: 0.5, rotate: -10 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ delay: 0.15, type: "spring", stiffness: 200 }}
              className={`w-28 h-28 rounded-[2rem] ${slide.bg} flex items-center justify-center mb-10 relative`}
            >
              <div className={`absolute inset-0 rounded-[2rem] bg-gradient-to-br ${slide.gradient} opacity-10`} />
              <slide.icon size={48} className="text-foreground relative z-10" strokeWidth={1.5} />
            </motion.div>

            <h1 className="text-2xl font-heading font-bold text-foreground mb-3 leading-tight">
              {lang === "fr" ? slide.titleFr : slide.titleEn}
            </h1>
            <p className="text-sm text-muted-foreground leading-relaxed max-w-[280px]">
              {lang === "fr" ? slide.descFr : slide.descEn}
            </p>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Bottom */}
      <div className="px-8 pb-10 space-y-6">
        {/* Dots */}
        <div className="flex justify-center gap-2">
          {slides.map((_, i) => (
            <motion.button
              key={i}
              onClick={() => setCurrent(i)}
              animate={{ width: i === current ? 24 : 8 }}
              className={`h-2 rounded-full transition-colors ${i === current ? "bg-primary" : "bg-muted-foreground/25"}`}
            />
          ))}
        </div>

        {/* CTA */}
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={next}
          className="w-full py-3.5 rounded-2xl gradient-primary text-primary-foreground font-semibold text-sm flex items-center justify-center gap-2 shadow-lg"
          style={{ boxShadow: '0 8px 24px -8px hsl(220 80% 50% / 0.4)' }}
        >
          {current < slides.length - 1
            ? (lang === "fr" ? "Suivant" : "Next")
            : (lang === "fr" ? "Commencer" : "Get Started")}
          <ArrowRight size={16} />
        </motion.button>
      </div>
    </div>
  );
};

export default OnboardingPage;
