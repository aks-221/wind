import { useState, useCallback } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import windLogo from "@/assets/wind-logo.png";
import { Delete } from "lucide-react";

const PinPage = () => {
  const navigate = useNavigate();
  const [pin, setPin] = useState("");
  const [error, setError] = useState(false);
  const correctPin = localStorage.getItem("wind_pin") || "1234";

  const handlePress = useCallback((digit: string) => {
    if (pin.length >= 4) return;
    const newPin = pin + digit;
    setPin(newPin);
    setError(false);

    if (newPin.length === 4) {
      if (newPin === correctPin) {
        setTimeout(() => navigate("/"), 300);
      } else {
        setTimeout(() => {
          setError(true);
          setPin("");
        }, 300);
      }
    }
  }, [pin, navigate]);

  const handleDelete = () => {
    setPin(pin.slice(0, -1));
    setError(false);
  };

  return (
    <div className="min-h-screen bg-background max-w-md mx-auto flex flex-col items-center justify-center px-6">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-10"
      >
        <img src={windLogo} alt="WinD" className="w-16 h-16 mx-auto mb-4 object-contain" />
        <h1 className="text-xl font-heading font-bold text-foreground">Entrez votre code PIN</h1>
        <p className="text-sm text-muted-foreground mt-1">Code par défaut: 1234</p>
      </motion.div>

      {/* PIN dots */}
      <div className="flex gap-4 mb-8">
        {[0, 1, 2, 3].map((i) => (
          <motion.div
            key={i}
            animate={error ? { x: [-4, 4, -4, 4, 0] } : {}}
            transition={{ duration: 0.3 }}
            className={`w-4 h-4 rounded-full transition-all ${
              i < pin.length
                ? error ? "bg-destructive" : "gradient-primary"
                : "bg-muted border-2 border-border"
            }`}
          />
        ))}
      </div>

      {error && (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-destructive text-sm mb-4"
        >
          Code incorrect, réessayez
        </motion.p>
      )}

      {/* Keypad */}
      <div className="grid grid-cols-3 gap-4 w-64">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "del"].map((key) => (
          <button
            key={key}
            onClick={() => {
              if (key === "del") handleDelete();
              else if (key) handlePress(key);
            }}
            className={`h-16 rounded-2xl text-xl font-semibold transition-all ${
              key === ""
                ? "invisible"
                : key === "del"
                ? "flex items-center justify-center text-muted-foreground hover:bg-muted"
                : "bg-muted hover:bg-muted/70 text-foreground active:scale-95"
            }`}
          >
            {key === "del" ? <Delete size={22} /> : key}
          </button>
        ))}
      </div>

      <button
        onClick={() => {
          localStorage.removeItem("wind_auth");
          navigate("/auth");
        }}
        className="mt-8 text-sm text-muted-foreground hover:text-foreground"
      >
        Se déconnecter
      </button>
    </div>
  );
};

export default PinPage;
