import { useState, useMemo, useRef, useCallback, useEffect } from "react";
import { motion } from "framer-motion";
import { ArrowDownLeft, QrCode, Share2, Copy, Check, Download, EyeOff, Eye, UserCheck, RefreshCw } from "lucide-react";
import ServicePageLayout from "@/components/ServicePageLayout";
import { useAuth } from "@/hooks/useAuth";
import { useLanguageStore } from "@/stores/languageStore";
import { toast } from "sonner";

const DepositPage = () => {
  const { user } = useAuth();
  const { language } = useLanguageStore();
  const [copied, setCopied] = useState(false);
  const [showQR, setShowQR] = useState(true);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [qrSeed, setQrSeed] = useState(0);

  // Auto-rotate QR every 15 seconds
  useEffect(() => {
    const interval = setInterval(() => setQrSeed(s => s + 1), 15000);
    return () => clearInterval(interval);
  }, []);

  const walletId = user?.id?.slice(0, 8).toUpperCase() || "XXXXXXXX";
  const walletLink = `wind://pay/${walletId}`;

  const text = useMemo(() => language === "fr" ? {
    title: "Recevoir",
    yourQR: "Votre QR de réception",
    scanToSend: "Faites scanner ce code pour recevoir de l'argent",
    walletId: "ID Portefeuille",
    share: "Partager",
    copy: "Copier",
    copied: "Copié !",
    hideQR: "Masquer le code",
    showQR: "Afficher le code",
    download: "Télécharger",
    agentDeposit: "Dépôt via Agent WinD",
    agentDesc: "Présentez ce QR à un agent WinD pour effectuer un dépôt sur votre portefeuille. L'agent scannera votre code, saisira le montant et confirmera la transaction.",
    agentSteps: "1. Montrez votre QR → 2. L'agent scanne → 3. Montant confirmé → 4. Dépôt instantané",
  } : {
    title: "Receive",
    yourQR: "Your receiving QR",
    scanToSend: "Have this code scanned to receive money",
    walletId: "Wallet ID",
    share: "Share",
    copy: "Copy",
    copied: "Copied!",
    hideQR: "Hide code",
    showQR: "Show code",
    download: "Download",
    agentDeposit: "Deposit via WinD Agent",
    agentDesc: "Show this QR to a WinD agent to deposit money into your wallet. The agent will scan your code, enter the amount and confirm the transaction.",
    agentSteps: "1. Show your QR → 2. Agent scans → 3. Amount confirmed → 4. Instant deposit",
  }, [language]);

  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(walletLink);
    setCopied(true);
    toast.success(text.copied);
    setTimeout(() => setCopied(false), 2000);
  }, [walletLink, text.copied]);

  const handleShare = useCallback(async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: "WinD",
          text: language === "fr" ? `Envoyez-moi de l'argent sur WinD: ${walletId}` : `Send me money on WinD: ${walletId}`,
          url: walletLink,
        });
      } catch { /* user cancelled */ }
    } else {
      handleCopy();
    }
  }, [language, walletId, walletLink, handleCopy]);

  const handleDownload = useCallback(() => {
    // Draw QR-like image to canvas and download
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.width = 400;
    canvas.height = 480;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, 400, 480);

    // Draw a simple QR-like pattern
    ctx.fillStyle = "#1a1a2e";
    const size = 12;
    const offset = 50;
    for (let row = 0; row < 25; row++) {
      for (let col = 0; col < 25; col++) {
        if (Math.random() > 0.5 || (row < 7 && col < 7) || (row < 7 && col > 17) || (row > 17 && col < 7)) {
          ctx.fillRect(offset + col * size, offset + row * size, size - 1, size - 1);
        }
      }
    }

    // Add text
    ctx.fillStyle = "#1a1a2e";
    ctx.font = "bold 16px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`WinD - ${walletId}`, 200, 420);
    ctx.font = "12px sans-serif";
    ctx.fillStyle = "#666";
    ctx.fillText(walletLink, 200, 445);

    const link = document.createElement("a");
    link.download = `WinD-QR-${walletId}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
    toast.success(language === "fr" ? "QR téléchargé !" : "QR downloaded!");
  }, [walletId, walletLink, language]);

  return (
    <ServicePageLayout title={text.title} icon={ArrowDownLeft} iconColor="bg-success/20 text-success">
      <canvas ref={canvasRef} className="hidden" />
      <div className="space-y-6">
        {/* QR Code Display */}
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="rounded-2xl bg-card border border-border p-6">
          <h3 className="text-center font-semibold text-foreground mb-4">{text.yourQR}</h3>
          
          {showQR ? (
            <motion.div key={qrSeed} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="bg-white rounded-xl p-6 mx-auto max-w-[200px] relative">
              <div className="w-full aspect-square bg-gradient-to-br from-primary/10 to-primary/5 rounded-lg flex items-center justify-center relative">
                <QrCode size={120} className="text-primary" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                    <span className="text-primary-foreground text-xs font-bold">W</span>
                  </div>
                </div>
              </div>
              <div className="absolute -bottom-2 -right-2 w-6 h-6 rounded-full bg-success flex items-center justify-center">
                <RefreshCw size={10} className="text-success-foreground animate-spin" style={{ animationDuration: "15s" }} />
              </div>
            </motion.div>
          ) : (
            <div className="w-[200px] h-[200px] mx-auto bg-muted rounded-xl flex items-center justify-center">
              <EyeOff size={40} className="text-muted-foreground/30" />
            </div>
          )}

          <p className="text-center text-xs text-muted-foreground mt-4">{text.scanToSend}</p>

          {/* Wallet ID */}
          <div className="mt-4 p-3 rounded-xl bg-muted flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">{text.walletId}</p>
              <p className="text-sm font-mono font-bold text-foreground">{walletId}</p>
            </div>
            <button onClick={handleCopy} className="w-10 h-10 rounded-lg bg-card flex items-center justify-center text-foreground">
              {copied ? <Check size={16} className="text-success" /> : <Copy size={16} />}
            </button>
          </div>
        </motion.div>

        {/* Action Buttons */}
        <div className="grid grid-cols-3 gap-2">
          <button onClick={handleShare} className="flex flex-col items-center gap-2 p-4 rounded-xl bg-card border border-border hover:border-primary/30 transition-colors">
            <Share2 size={20} className="text-primary" />
            <span className="text-xs font-medium text-foreground">{text.share}</span>
          </button>
          <button onClick={handleCopy} className="flex flex-col items-center gap-2 p-4 rounded-xl bg-card border border-border hover:border-primary/30 transition-colors">
            {copied ? <Check size={20} className="text-success" /> : <Copy size={20} className="text-primary" />}
            <span className="text-xs font-medium text-foreground">{copied ? text.copied : text.copy}</span>
          </button>
          <button onClick={handleDownload} className="flex flex-col items-center gap-2 p-4 rounded-xl bg-card border border-border hover:border-primary/30 transition-colors">
            <Download size={20} className="text-primary" />
            <span className="text-xs font-medium text-foreground">{text.download}</span>
          </button>
        </div>

        {/* Toggle QR visibility */}
        <button onClick={() => setShowQR(!showQR)} className="w-full py-3 rounded-xl bg-muted text-foreground text-sm font-medium flex items-center justify-center gap-2">
          {showQR ? <EyeOff size={16} /> : <Eye size={16} />}
          {showQR ? text.hideQR : text.showQR}
        </button>

        {/* Agent Deposit Info */}
        <div className="p-4 rounded-xl bg-accent/50 border border-primary/20">
          <div className="flex items-center gap-2 mb-2">
            <UserCheck size={18} className="text-primary" />
            <h4 className="font-semibold text-foreground">{text.agentDeposit}</h4>
          </div>
          <p className="text-xs text-muted-foreground mb-2">{text.agentDesc}</p>
          <p className="text-[10px] text-primary font-medium">{text.agentSteps}</p>
        </div>
      </div>
    </ServicePageLayout>
  );
};

export default DepositPage;
