import { useRef, useState, useMemo, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { Flashlight, Image, Send, ArrowLeft, Wallet, VideoOff } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useLanguageStore } from "@/stores/languageStore";
import { notifyPayment } from "@/stores/notificationStore";
import { toast } from "sonner";

const ScannerPage = () => {
  const navigate = useNavigate();
  const { language } = useLanguageStore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [scanned, setScanned] = useState(false);
  const [flashOn, setFlashOn] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState(false);

  const t = useMemo(() => language === "fr" ? {
    pay: "Payer",
    detected: "Paiement détecté", cancel: "Annuler", payAction: "Payer",
    scanPay: "Placez le QR code dans le cadre",
    flash: "Flash", gallery: "Galerie", amount: "Montant",
    cameraError: "Caméra non disponible",
    cameraErrorDesc: "Autorisez l'accès à la caméra",
  } : {
    pay: "Pay",
    detected: "Payment detected", cancel: "Cancel", payAction: "Pay",
    scanPay: "Place QR code in the frame",
    flash: "Flash", gallery: "Gallery", amount: "Amount",
    cameraError: "Camera unavailable",
    cameraErrorDesc: "Allow camera access",
  }, [language]);

  const startCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setCameraReady(true);
      }
    } catch {
      setCameraError(true);
    }
  }, []);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setCameraReady(false);
  }, []);

  const toggleFlash = useCallback(async () => {
    const track = streamRef.current?.getVideoTracks()[0];
    if (track) {
      try {
        const capabilities = track.getCapabilities?.() as any;
        if (capabilities?.torch) {
          await (track as any).applyConstraints({ advanced: [{ torch: !flashOn }] });
          setFlashOn(!flashOn);
        } else {
          toast.error(language === "fr" ? "Flash non supporté" : "Flash not supported");
        }
      } catch {
        toast.error(language === "fr" ? "Flash non disponible" : "Flash unavailable");
      }
    }
  }, [flashOn, language]);

  useEffect(() => {
    startCamera();
    return () => stopCamera();
  }, [startCamera, stopCamera]);

  // Simulated scan — in production, integrate a QR decoder library
  const handleScan = () => {
    setScanned(true);
    setTimeout(() => setScanned(false), 8000);
  };

  const handlePay = () => {
    notifyPayment("Boutique Chez Fatou", 7500);
    toast.success(language === "fr" ? "Paiement effectué !" : "Payment successful!");
    setScanned(false);
    setTimeout(() => navigate("/"), 500);
  };

  return (
    <div className="min-h-screen bg-black max-w-md mx-auto relative flex flex-col overflow-hidden">
      {/* Camera feed */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className="absolute inset-0 w-full h-full object-cover"
      />

      {/* Header */}
      <div className="flex items-center justify-between px-5 pt-6 pb-3 z-10 relative">
        <button onClick={() => navigate(-1)} className="w-10 h-10 rounded-full bg-black/30 backdrop-blur flex items-center justify-center active:scale-95 transition-transform">
          <ArrowLeft size={18} className="text-white" />
        </button>
        <h1 className="text-base font-heading font-bold text-white">{t.pay}</h1>
        <div className="w-10" />
      </div>

      {/* Scanner overlay */}
      <div className="flex-1 flex flex-col items-center justify-center px-8 relative z-10">
        {cameraError && (
          <div className="text-center mb-8">
            <div className="w-16 h-16 rounded-full bg-white/10 flex items-center justify-center mx-auto mb-3">
              <VideoOff size={28} className="text-white/60" />
            </div>
            <p className="text-white/80 text-sm font-medium">{t.cameraError}</p>
            <p className="text-white/40 text-xs mt-1">{t.cameraErrorDesc}</p>
          </div>
        )}

        {/* Scanner frame */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="relative w-72 h-72 mb-6"
          onClick={handleScan}
        >
          <div className="absolute top-0 left-0 w-16 h-16 border-t-[3px] border-l-[3px] border-white rounded-tl-3xl" />
          <div className="absolute top-0 right-0 w-16 h-16 border-t-[3px] border-r-[3px] border-white rounded-tr-3xl" />
          <div className="absolute bottom-0 left-0 w-16 h-16 border-b-[3px] border-l-[3px] border-white rounded-bl-3xl" />
          <div className="absolute bottom-0 right-0 w-16 h-16 border-b-[3px] border-r-[3px] border-white rounded-br-3xl" />

          <motion.div
            animate={{ y: [0, 256, 0] }}
            transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
            className="absolute top-2 left-4 right-4 h-[2px] rounded-full bg-gradient-to-r from-transparent via-primary to-transparent shadow-[0_0_12px_hsl(var(--primary))]"
          />
        </motion.div>

        {!scanned && (
          <p className="text-white/50 text-sm text-center">{t.scanPay}</p>
        )}

        {/* Scanned result */}
        {scanned && (
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} className="mt-4 w-full p-5 rounded-2xl bg-white text-black">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                <Wallet size={18} className="text-primary" />
              </div>
              <div>
                <p className="font-semibold text-sm">{t.detected}</p>
                <p className="text-xs text-black/50">Boutique Chez Fatou</p>
              </div>
            </div>
            <p className="text-2xl font-bold text-center mb-4">7 500 FCFA</p>
            <div className="flex gap-2">
              <button onClick={() => setScanned(false)} className="flex-1 py-3 rounded-xl bg-gray-100 text-black text-sm font-semibold active:scale-95 transition-transform">{t.cancel}</button>
              <button onClick={handlePay} className="flex-1 py-3 rounded-xl bg-primary text-white text-sm font-semibold active:scale-95 transition-transform">{t.payAction}</button>
            </div>
          </motion.div>
        )}
      </div>

      {/* Bottom action bar */}
      <div className="flex items-center justify-center gap-8 pb-12 pt-4 relative z-10">
        <button onClick={toggleFlash} className="flex flex-col items-center gap-1.5">
          <div className={`w-14 h-14 rounded-full flex items-center justify-center transition-colors ${flashOn ? "bg-primary" : "bg-black/30 backdrop-blur"}`}>
            <Flashlight size={20} className="text-white" />
          </div>
          <span className="text-[10px] text-white/50">{t.flash}</span>
        </button>
        <button onClick={() => fileInputRef.current?.click()} className="flex flex-col items-center gap-1.5">
          <div className="w-14 h-14 rounded-full bg-black/30 backdrop-blur flex items-center justify-center">
            <Image size={20} className="text-white" />
          </div>
          <span className="text-[10px] text-white/50">{t.gallery}</span>
        </button>
        <button onClick={() => navigate("/send")} className="flex flex-col items-center gap-1.5">
          <div className="w-14 h-14 rounded-full bg-black/30 backdrop-blur flex items-center justify-center">
            <Send size={20} className="text-white" />
          </div>
          <span className="text-[10px] text-white/50">{t.amount}</span>
        </button>
      </div>

      <input ref={fileInputRef} type="file" accept="image/*" className="hidden" />
    </div>
  );
};

export default ScannerPage;
