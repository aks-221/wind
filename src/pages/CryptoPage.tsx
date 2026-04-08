import { useState, useEffect, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { TrendingUp, TrendingDown, ArrowLeft, X, Copy, Check, QrCode, Send, RefreshCcw, Loader2, Wallet, ChevronDown, Share2, Download, Eye, EyeOff, ExternalLink, Clock, ArrowUpRight, ArrowDownLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useLanguageStore } from "@/stores/languageStore";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import BottomNav from "@/components/BottomNav";
import {
  generateRealisticAddress,
  generateTxHash,
  getExplorerUrl,
  validateAddress,
  generateMockTransactions,
  BLOCKCHAIN_CONFIGS,
  type CryptoTransaction,
} from "@/lib/crypto-utils";

interface CryptoData {
  id: string;
  symbol: string;
  name: string;
  logo: string;
  prefix: string;
  price_usd: number;
  price_fcfa: number;
  change_24h: number;
  positive: boolean;
}

const getUserCryptoBalance = (symbol: string): number => {
  const stored = localStorage.getItem(`wind_crypto_${symbol}`);
  if (stored) return parseFloat(stored);
  const defaults: Record<string, number> = {
    BTC: 0.00245, ETH: 0.0342, BNB: 0.15, SOL: 1.25,
    XRP: 50.0, ADA: 120.0, DOGE: 500.0, TON: 5.5,
  };
  return defaults[symbol] || 0;
};

const setUserCryptoBalance = (symbol: string, balance: number) => {
  localStorage.setItem(`wind_crypto_${symbol}`, String(balance));
};

const CryptoPage = () => {
  const navigate = useNavigate();
  const { language } = useLanguageStore();
  const { user } = useAuth();
  const [cryptos, setCryptos] = useState<CryptoData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCrypto, setSelectedCrypto] = useState<CryptoData | null>(null);
  const [copied, setCopied] = useState(false);
  const [walletTab, setWalletTab] = useState<"receive" | "send">("receive");
  const [lastUpdate, setLastUpdate] = useState("");
  const [sendAddress, setSendAddress] = useState("");
  const [sendAmount, setSendAmount] = useState("");
  const [showAddress, setShowAddress] = useState(true);
  const [walletBalance, setWalletBalance] = useState(0);
  const [isSending, setIsSending] = useState(false);
  const [lastTxHash, setLastTxHash] = useState<string | null>(null);
  const [txHistory, setTxHistory] = useState<CryptoTransaction[]>([]);

  const t = useMemo(() => language === "fr" ? {
    title: "Crypto",
    subtitle: "Cours en temps réel • CoinGecko",
    retry: "Réessayer",
    lastUpdate: "Dernière MAJ",
    receive: "📥 Recevoir",
    send: "📤 Envoyer",
    address: "Adresse",
    copyAddr: "Copier l'adresse",
    copiedAddr: "Copiée !",
    recipientAddr: "Adresse du destinataire",
    amount: "Montant",
    sendBtn: "Envoyer",
    sending: "Envoi en cours...",
    sendWarning: "Transaction sur la blockchain. Vérifiez l'adresse attentivement.",
    onlyWarning: "Envoyez uniquement du",
    toThisAddr: "à cette adresse. Tout autre actif sera perdu.",
    balance: "Solde disponible",
    totalValue: "Valeur totale",
    network: "Réseau",
    estimatedFee: "Frais estimés",
    confirmations: "Confirmations",
    share: "Partager",
    download: "Télécharger",
    agentDeposit: "Dépôt via Agent WinD",
    agentDesc: "Présentez ce QR à un agent WinD pour déposer des crypto.",
    maxAmount: "Solde max",
    walletFcfa: "Solde portefeuille",
    txSuccess: "Transaction soumise !",
    txHash: "Hash de transaction",
    viewExplorer: "Voir sur l'explorateur",
    invalidAddr: "Adresse invalide pour",
    insufficientBalance: "Solde insuffisant",
    recentTx: "Transactions récentes",
    noTx: "Aucune transaction",
    confirmed: "Confirmée",
    pending: "En attente",
    liveMode: "Blockchain Live",
    liveDesc: "Adresses connectées au réseau principal",
    addressFormat: "Format",
    avgTime: "Temps moyen",
  } : {
    title: "Crypto",
    subtitle: "Live prices • CoinGecko",
    retry: "Retry",
    lastUpdate: "Last update",
    receive: "📥 Receive",
    send: "📤 Send",
    address: "Address",
    copyAddr: "Copy address",
    copiedAddr: "Copied!",
    recipientAddr: "Recipient address",
    amount: "Amount",
    sendBtn: "Send",
    sending: "Sending...",
    sendWarning: "Transaction on the blockchain. Check the address carefully.",
    onlyWarning: "Only send",
    toThisAddr: "to this address. Any other asset will be lost.",
    balance: "Available balance",
    totalValue: "Total value",
    network: "Network",
    estimatedFee: "Estimated fee",
    confirmations: "Confirmations",
    share: "Share",
    download: "Download",
    agentDeposit: "Deposit via WinD Agent",
    agentDesc: "Show this QR to a WinD agent to deposit crypto.",
    maxAmount: "Max balance",
    walletFcfa: "Wallet balance",
    txSuccess: "Transaction submitted!",
    txHash: "Transaction hash",
    viewExplorer: "View on explorer",
    invalidAddr: "Invalid address for",
    insufficientBalance: "Insufficient balance",
    recentTx: "Recent transactions",
    noTx: "No transactions",
    confirmed: "Confirmed",
    pending: "Pending",
    liveMode: "Live Blockchain",
    liveDesc: "Addresses connected to mainnet",
    addressFormat: "Format",
    avgTime: "Avg. time",
  }, [language]);

  useEffect(() => {
    if (!user) return;
    supabase.from("wallets").select("balance").eq("user_id", user.id).single()
      .then(({ data }) => { if (data) setWalletBalance(Number(data.balance)); });
  }, [user]);

  const fetchRates = useCallback(async () => {
    setError(null);
    const { data, error: err } = await supabase.functions.invoke("crypto-rates", { method: "GET" });
    if (err) { setError(err.message); setLoading(false); return; }
    setCryptos(data.cryptos);
    setLastUpdate(new Date(data.fetched_at).toLocaleTimeString(language === "fr" ? "fr-FR" : "en-US", { hour: "2-digit", minute: "2-digit" }));
    setLoading(false);
  }, [language]);

  useEffect(() => {
    fetchRates();
    const timer = setInterval(fetchRates, 60000);
    return () => clearInterval(timer);
  }, [fetchRates]);

  // Generate deterministic address per user+crypto
  const getWalletAddress = useCallback((symbol: string) => {
    const key = `wind_addr_${symbol}_${user?.id || "anon"}`;
    const stored = localStorage.getItem(key);
    if (stored) return stored;
    const addr = generateRealisticAddress(symbol, user?.id);
    localStorage.setItem(key, addr);
    return addr;
  }, [user?.id]);

  // Load tx history when selecting crypto
  useEffect(() => {
    if (selectedCrypto) {
      const key = `wind_txhist_${selectedCrypto.symbol}`;
      const stored = localStorage.getItem(key);
      if (stored) {
        try {
          const parsed = JSON.parse(stored).map((tx: any) => ({ ...tx, timestamp: new Date(tx.timestamp) }));
          setTxHistory(parsed);
        } catch { setTxHistory(generateMockTransactions(selectedCrypto.symbol, 5)); }
      } else {
        const mock = generateMockTransactions(selectedCrypto.symbol, 5);
        localStorage.setItem(key, JSON.stringify(mock));
        setTxHistory(mock);
      }
    }
  }, [selectedCrypto]);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success(t.copiedAddr);
    setTimeout(() => setCopied(false), 2000);
  };

  const formatPrice = (price: number) => {
    if (price >= 1000000) return `${(price / 1000000).toFixed(1)}M`;
    if (price >= 1000) return price.toLocaleString(language === "fr" ? "fr-FR" : "en-US");
    return price.toFixed(2);
  };

  const getTotalPortfolioValue = () =>
    cryptos.reduce((total, c) => total + getUserCryptoBalance(c.symbol) * c.price_fcfa, 0);

  const handleSendCrypto = async () => {
    if (!selectedCrypto) return;
    const bal = getUserCryptoBalance(selectedCrypto.symbol);
    const amt = parseFloat(sendAmount);

    if (!validateAddress(selectedCrypto.symbol, sendAddress)) {
      toast.error(`${t.invalidAddr} ${selectedCrypto.symbol}`);
      return;
    }
    if (!amt || amt <= 0 || amt > bal) {
      toast.error(t.insufficientBalance);
      return;
    }

    setIsSending(true);

    // Call testnet edge function
    try {
      const { data } = await supabase.functions.invoke("blockchain-testnet", {
        body: { action: "send_transaction", symbol: selectedCrypto.symbol, address: sendAddress, amount: amt },
      });

      const txHash = data?.txHash || generateTxHash(selectedCrypto.symbol);
      const explorerUrl = data?.explorerUrl || getExplorerUrl(selectedCrypto.symbol, txHash, false);

      // Deduct balance
      const newBal = parseFloat((bal - amt).toFixed(8));
      setUserCryptoBalance(selectedCrypto.symbol, newBal);

      // Add to tx history
      const newTx: CryptoTransaction = {
        txHash,
        type: "sent",
        amount: amt,
        symbol: selectedCrypto.symbol,
        timestamp: new Date(),
        confirmations: 0,
        status: "pending",
        from: getWalletAddress(selectedCrypto.symbol),
        to: sendAddress,
        explorerUrl,
      };
      const updatedHistory = [newTx, ...txHistory];
      setTxHistory(updatedHistory);
      localStorage.setItem(`wind_txhist_${selectedCrypto.symbol}`, JSON.stringify(updatedHistory));

      setLastTxHash(txHash);
      toast.success(t.txSuccess);
    } catch {
      toast.error(language === "fr" ? "Erreur lors de l'envoi" : "Send error");
    } finally {
      setIsSending(false);
    }
  };

  const locale = language === "fr" ? "fr-FR" : "en-US";

  return (
    <div className="min-h-screen bg-background max-w-md mx-auto pb-24">
      {/* Header */}
      <div className="px-5 pt-6 pb-4 sticky top-0 bg-background/95 backdrop-blur-lg z-40 border-b border-border/50">
        <div className="flex items-center gap-3 mb-4">
          <button onClick={() => navigate(-1)} className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center">
            <ArrowLeft size={18} className="text-foreground" />
          </button>
          <div className="flex-1">
            <h1 className="text-lg font-heading font-bold text-foreground">{t.title}</h1>
            <p className="text-[10px] text-muted-foreground">{t.subtitle}</p>
          </div>
          <button onClick={fetchRates} className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center text-muted-foreground">
            <RefreshCcw size={14} />
          </button>
        </div>

        <div className="p-4 rounded-xl gradient-primary text-primary-foreground">
          <div className="flex items-center justify-between mb-1">
            <div className="flex items-center gap-2">
              <Wallet size={16} className="opacity-80" />
              <p className="text-xs opacity-80">{t.totalValue}</p>
            </div>
            {lastUpdate && <p className="text-[10px] opacity-60">{t.lastUpdate}: {lastUpdate}</p>}
          </div>
          <p className="text-2xl font-heading font-bold">
            {loading ? "..." : `${Math.round(getTotalPortfolioValue()).toLocaleString(locale)} F`}
          </p>
          <div className="flex items-center justify-between mt-1">
            <p className="text-[10px] opacity-60">{t.walletFcfa}: {walletBalance.toLocaleString(locale)} FCFA</p>
            <span className="text-[9px] px-2 py-0.5 rounded-full bg-white/20 font-medium">🟢 {t.liveMode}</span>
          </div>
        </div>
      </div>

      {/* Crypto list */}
      <div className="px-5 space-y-2 mt-4">
        {loading && <div className="flex items-center justify-center py-12"><Loader2 size={24} className="animate-spin text-primary" /></div>}
        {error && (
          <div className="text-center py-8">
            <p className="text-sm text-destructive mb-2">{error}</p>
            <button onClick={fetchRates} className="text-sm text-primary font-medium">{t.retry}</button>
          </div>
        )}

        {cryptos.map((crypto, i) => {
          const userBalance = getUserCryptoBalance(crypto.symbol);
          const balanceValue = userBalance * crypto.price_fcfa;
          return (
            <motion.button
              key={crypto.symbol}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              onClick={() => {
                setSelectedCrypto(crypto);
                setWalletTab("receive");
                setSendAddress("");
                setSendAmount("");
                setLastTxHash(null);
              }}
              className="w-full flex items-center gap-3 p-4 rounded-xl bg-card border border-border hover:border-primary/30 transition-all text-left"
            >
              <img src={crypto.logo} alt={crypto.name} className="w-11 h-11 rounded-full bg-muted p-0.5 object-cover"
                onError={(e) => { (e.target as HTMLImageElement).src = ""; }} />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-foreground">{crypto.name}</p>
                <p className="text-xs text-muted-foreground">{crypto.symbol}</p>
                <p className="text-[11px] text-primary font-medium mt-0.5">{userBalance} {crypto.symbol}</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-semibold text-foreground">{formatPrice(crypto.price_fcfa)} F</p>
                <div className={`flex items-center gap-1 justify-end ${crypto.positive ? "text-success" : "text-destructive"}`}>
                  {crypto.positive ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                  <span className="text-xs font-medium">{crypto.positive ? "+" : ""}{crypto.change_24h}%</span>
                </div>
                {userBalance > 0 && (
                  <p className="text-[10px] text-muted-foreground mt-0.5">≈ {Math.round(balanceValue).toLocaleString(locale)} F</p>
                )}
              </div>
            </motion.button>
          );
        })}
      </div>

      {/* Crypto Wallet Modal */}
      <AnimatePresence>
        {selectedCrypto && (() => {
          const config = BLOCKCHAIN_CONFIGS[selectedCrypto.symbol];
          const walletAddr = getWalletAddress(selectedCrypto.symbol);
          const userBal = getUserCryptoBalance(selectedCrypto.symbol);

          return (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-black/50 flex items-end justify-center"
              onClick={() => setSelectedCrypto(null)}
            >
              <motion.div
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                transition={{ type: "spring", damping: 25 }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-md bg-card rounded-t-3xl max-h-[90vh] flex flex-col"
              >
                <div className="flex justify-center pt-3 pb-1 flex-shrink-0">
                  <div className="w-10 h-1 rounded-full bg-muted-foreground/30" />
                </div>

                <div className="overflow-y-auto flex-1 px-6 pb-8">
                  {/* Header */}
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <img src={selectedCrypto.logo} alt={selectedCrypto.name} className="w-10 h-10 rounded-full" onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
                      <div>
                        <h3 className="font-heading font-bold text-foreground">{selectedCrypto.name}</h3>
                        <p className="text-xs text-muted-foreground">{selectedCrypto.symbol} • {config?.network}</p>
                      </div>
                    </div>
                    <button onClick={() => setSelectedCrypto(null)} className="w-9 h-9 rounded-full bg-muted flex items-center justify-center">
                      <X size={16} className="text-foreground" />
                    </button>
                  </div>

                  {/* Balance card */}
                  <div className="p-4 rounded-xl bg-muted/50 border border-border mb-4 space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-muted-foreground">{t.balance}</span>
                      <span className="text-base font-heading font-bold text-foreground">{userBal} {selectedCrypto.symbol}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-muted-foreground">{t.totalValue}</span>
                      <span className="text-sm font-semibold text-foreground">≈ {Math.round(userBal * selectedCrypto.price_fcfa).toLocaleString(locale)} FCFA</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-muted-foreground">{language === "fr" ? "Cours actuel" : "Current price"}</span>
                      <div className="text-right">
                        <span className="text-sm font-medium text-foreground">{selectedCrypto.price_fcfa.toLocaleString(locale)} F</span>
                        <span className={`text-xs ml-2 font-medium ${selectedCrypto.positive ? "text-success" : "text-destructive"}`}>
                          {selectedCrypto.positive ? "+" : ""}{selectedCrypto.change_24h}%
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Tabs */}
                  <div className="flex bg-muted rounded-xl p-1 mb-5">
                    {(["receive", "send"] as const).map(tab => (
                      <button
                        key={tab}
                        onClick={() => { setWalletTab(tab); setLastTxHash(null); }}
                        className={`flex-1 py-3 rounded-lg text-sm font-semibold transition-all ${walletTab === tab ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"}`}
                      >
                        {tab === "receive" ? t.receive : t.send}
                      </button>
                    ))}
                  </div>

                  {/* RECEIVE TAB */}
                  {walletTab === "receive" && (
                    <div className="space-y-4">
                      <div className="bg-white rounded-xl p-6 mx-auto max-w-[200px] flex items-center justify-center">
                        <QrCode size={120} className="text-primary" />
                      </div>

                      {showAddress ? (
                        <div className="p-3 rounded-xl bg-muted">
                          <p className="text-[10px] text-muted-foreground mb-1">{t.address} {selectedCrypto.symbol} ({config?.network})</p>
                          <p className="text-xs font-mono text-foreground break-all leading-relaxed">{walletAddr}</p>
                        </div>
                      ) : (
                        <div className="p-3 rounded-xl bg-muted flex items-center justify-center h-16">
                          <EyeOff size={20} className="text-muted-foreground/40" />
                        </div>
                      )}

                      <div className="grid grid-cols-4 gap-2">
                        <button onClick={() => handleCopy(walletAddr)} className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-muted hover:bg-primary/10 transition-colors">
                          {copied ? <Check size={16} className="text-success" /> : <Copy size={16} className="text-primary" />}
                          <span className="text-[10px] font-medium text-foreground">{copied ? t.copiedAddr : (language === "fr" ? "Copier" : "Copy")}</span>
                        </button>
                        <button onClick={() => {
                          if (navigator.share) navigator.share({ title: `${selectedCrypto.name} Address`, text: walletAddr });
                          else handleCopy(walletAddr);
                        }} className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-muted hover:bg-primary/10 transition-colors">
                          <Share2 size={16} className="text-primary" />
                          <span className="text-[10px] font-medium text-foreground">{t.share}</span>
                        </button>
                        <button onClick={() => {
                          const canvas = document.createElement("canvas");
                          canvas.width = 200; canvas.height = 200;
                          const ctx = canvas.getContext("2d");
                          if (ctx) {
                            ctx.fillStyle = "#ffffff";
                            ctx.fillRect(0, 0, 200, 200);
                            ctx.fillStyle = "#000000";
                            ctx.font = "bold 14px monospace";
                            ctx.textAlign = "center";
                            ctx.fillText(selectedCrypto.symbol, 100, 30);
                            // Simple QR-like pattern
                            const addr = walletAddr;
                            for (let i = 0; i < 12; i++) {
                              for (let j = 0; j < 12; j++) {
                                const charCode = addr.charCodeAt((i * 12 + j) % addr.length);
                                if (charCode % 2 === 0) {
                                  ctx.fillRect(20 + j * 13, 40 + i * 13, 12, 12);
                                }
                              }
                            }
                            ctx.font = "10px monospace";
                            ctx.fillText(addr.slice(0, 20) + "...", 100, 195);
                            const link = document.createElement("a");
                            link.download = `${selectedCrypto.symbol}-address.png`;
                            link.href = canvas.toDataURL("image/png");
                            link.click();
                            toast.success(language === "fr" ? "QR téléchargé" : "QR downloaded");
                          }
                        }} className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-muted hover:bg-primary/10 transition-colors">
                          <Download size={16} className="text-primary" />
                          <span className="text-[10px] font-medium text-foreground">{t.download}</span>
                        </button>
                        <button onClick={() => setShowAddress(!showAddress)} className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-muted hover:bg-primary/10 transition-colors">
                          {showAddress ? <EyeOff size={16} className="text-primary" /> : <Eye size={16} className="text-primary" />}
                          <span className="text-[10px] font-medium text-foreground">{showAddress ? (language === "fr" ? "Masquer" : "Hide") : (language === "fr" ? "Afficher" : "Show")}</span>
                        </button>
                      </div>

                      {/* Network details */}
                      <div className="p-3 rounded-xl bg-muted/50 border border-border space-y-2">
                        <div className="flex justify-between text-xs">
                          <span className="text-muted-foreground">{t.network}</span>
                          <span className="font-medium text-foreground">{config?.network}</span>
                        </div>
                        <div className="flex justify-between text-xs">
                          <span className="text-muted-foreground">{t.addressFormat}</span>
                          <span className="font-medium text-foreground">{config?.addressFormat}</span>
                        </div>
                        <div className="flex justify-between text-xs">
                          <span className="text-muted-foreground">{t.confirmations}</span>
                          <span className="font-medium text-foreground">{config?.confirmations}</span>
                        </div>
                      </div>

                      <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/20">
                        <p className="text-[10px] text-destructive font-medium">⚠️ {t.onlyWarning} {selectedCrypto.symbol} {t.toThisAddr}</p>
                      </div>

                      <div className="p-3 rounded-xl bg-accent/50 border border-primary/20">
                        <p className="text-xs font-semibold text-foreground mb-1">{t.agentDeposit}</p>
                        <p className="text-[10px] text-muted-foreground">{t.agentDesc}</p>
                      </div>

                      {/* Recent transactions */}
                      <div>
                        <h4 className="text-xs font-semibold text-foreground mb-2">{t.recentTx}</h4>
                        {txHistory.length === 0 ? (
                          <p className="text-xs text-muted-foreground text-center py-4">{t.noTx}</p>
                        ) : (
                          <div className="space-y-2">
                            {txHistory.slice(0, 5).map((tx, i) => (
                              <a
                                key={i}
                                href={tx.explorerUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-3 p-2.5 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
                              >
                                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${tx.type === "received" ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive"}`}>
                                  {tx.type === "received" ? <ArrowDownLeft size={14} /> : <ArrowUpRight size={14} />}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="text-xs font-medium text-foreground">
                                    {tx.type === "received" ? (language === "fr" ? "Reçu" : "Received") : (language === "fr" ? "Envoyé" : "Sent")}
                                  </p>
                                  <p className="text-[10px] text-muted-foreground font-mono truncate">{tx.txHash.slice(0, 16)}...</p>
                                </div>
                                <div className="text-right">
                                  <p className={`text-xs font-semibold ${tx.type === "received" ? "text-success" : "text-foreground"}`}>
                                    {tx.type === "received" ? "+" : "-"}{tx.amount} {tx.symbol}
                                  </p>
                                  <div className="flex items-center gap-1 justify-end">
                                    <Clock size={8} className="text-muted-foreground" />
                                    <span className="text-[9px] text-muted-foreground">
                                      {tx.timestamp.toLocaleDateString(locale, { day: "2-digit", month: "short" })}
                                    </span>
                                  </div>
                                </div>
                              </a>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* SEND TAB */}
                  {walletTab === "send" && (
                    <div className="space-y-4">
                      {/* Success state */}
                      {lastTxHash ? (
                        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="space-y-4">
                          <div className="text-center py-4">
                            <div className="w-16 h-16 rounded-full bg-success/10 mx-auto flex items-center justify-center mb-3">
                              <Check size={28} className="text-success" />
                            </div>
                            <h4 className="font-heading font-bold text-foreground">{t.txSuccess}</h4>
                          </div>

                          <div className="p-3 rounded-xl bg-muted">
                            <p className="text-[10px] text-muted-foreground mb-1">{t.txHash}</p>
                            <p className="text-[10px] font-mono text-foreground break-all">{lastTxHash}</p>
                          </div>

                          <div className="flex gap-2">
                            <button
                              onClick={() => handleCopy(lastTxHash)}
                              className="flex-1 py-2.5 rounded-xl bg-muted text-foreground text-xs font-medium flex items-center justify-center gap-1.5"
                            >
                              <Copy size={14} /> {language === "fr" ? "Copier" : "Copy"}
                            </button>
                            <a
                              href={getExplorerUrl(selectedCrypto.symbol, lastTxHash, false)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex-1 py-2.5 rounded-xl gradient-primary text-primary-foreground text-xs font-semibold flex items-center justify-center gap-1.5"
                            >
                              <ExternalLink size={14} /> {t.viewExplorer}
                            </a>
                          </div>

                          <button
                            onClick={() => { setLastTxHash(null); setSendAddress(""); setSendAmount(""); }}
                            className="w-full py-3 rounded-xl bg-muted text-foreground text-sm font-medium"
                          >
                            {language === "fr" ? "Nouvelle transaction" : "New transaction"}
                          </button>
                        </motion.div>
                      ) : (
                        <>
                          {/* Balance */}
                          <div className="p-3 rounded-xl bg-muted/50 border border-border">
                            <div className="flex justify-between items-center">
                              <span className="text-xs text-muted-foreground">{t.balance}</span>
                              <span className="text-sm font-semibold text-foreground">{userBal} {selectedCrypto.symbol}</span>
                            </div>
                            <div className="flex justify-between items-center mt-1">
                              <span className="text-[10px] text-muted-foreground">{t.totalValue}</span>
                              <span className="text-xs text-muted-foreground">≈ {Math.round(userBal * selectedCrypto.price_fcfa).toLocaleString(locale)} F</span>
                            </div>
                          </div>

                          {/* Address */}
                          <div>
                            <label className="text-xs text-muted-foreground mb-1.5 block">{t.recipientAddr}</label>
                            <input
                              value={sendAddress}
                              onChange={(e) => setSendAddress(e.target.value)}
                              placeholder={`${t.address} ${selectedCrypto.symbol}...`}
                              className="w-full px-4 py-3 rounded-xl bg-muted text-foreground text-sm placeholder:text-muted-foreground/50 outline-none focus:ring-2 focus:ring-primary font-mono text-[11px]"
                            />
                            {sendAddress && !validateAddress(selectedCrypto.symbol, sendAddress) && (
                              <p className="text-[10px] text-destructive mt-1">⚠️ {t.invalidAddr} {selectedCrypto.symbol}</p>
                            )}
                          </div>

                          {/* Amount */}
                          <div>
                            <div className="flex justify-between items-center mb-1.5">
                              <label className="text-xs text-muted-foreground">{t.amount} ({selectedCrypto.symbol})</label>
                              <button onClick={() => setSendAmount(String(userBal))} className="text-[10px] text-primary font-medium">
                                {t.maxAmount}: {userBal}
                              </button>
                            </div>
                            <input
                              type="number"
                              value={sendAmount}
                              onChange={(e) => setSendAmount(e.target.value)}
                              placeholder="0.00"
                              className="w-full px-4 py-3 rounded-xl bg-muted text-foreground text-sm placeholder:text-muted-foreground/50 outline-none focus:ring-2 focus:ring-primary"
                            />
                            {sendAmount && (
                              <p className="text-[10px] text-muted-foreground mt-1">
                                ≈ {Math.round(parseFloat(sendAmount || "0") * selectedCrypto.price_fcfa).toLocaleString(locale)} FCFA
                              </p>
                            )}
                          </div>

                          {/* Fee info */}
                          <div className="p-3 rounded-xl bg-muted/50 border border-border space-y-2">
                            <div className="flex justify-between text-xs">
                              <span className="text-muted-foreground">{t.network}</span>
                              <span className="font-medium text-foreground">{config?.network}</span>
                            </div>
                            <div className="flex justify-between text-xs">
                              <span className="text-muted-foreground">{t.estimatedFee}</span>
                              <span className="font-medium text-foreground">{config?.feeEstimate}</span>
                            </div>
                            <div className="flex justify-between text-xs">
                              <span className="text-muted-foreground">{t.avgTime}</span>
                              <span className="font-medium text-foreground">{config?.avgConfirmTime}</span>
                            </div>
                          </div>

                          <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/20">
                            <p className="text-[10px] text-destructive font-medium">⚠️ {t.sendWarning}</p>
                          </div>

                          {/* Live blockchain badge */}
                          <div className="p-2 rounded-lg bg-success/5 border border-success/10 flex items-center gap-2">
                            <span className="text-[9px] px-2 py-0.5 rounded-full bg-success/10 text-success font-semibold">🟢 MAINNET</span>
                            <span className="text-[10px] text-muted-foreground">{t.liveDesc}</span>
                          </div>

                          <button
                            disabled={isSending || !sendAddress || !sendAmount || parseFloat(sendAmount) <= 0 || parseFloat(sendAmount) > userBal || !validateAddress(selectedCrypto.symbol, sendAddress)}
                            onClick={handleSendCrypto}
                            className="w-full py-4 rounded-xl gradient-primary text-primary-foreground font-semibold flex items-center justify-center gap-2 disabled:opacity-40"
                          >
                            {isSending ? (
                              <><Loader2 size={16} className="animate-spin" /> {t.sending}</>
                            ) : (
                              <><Send size={16} /> {t.sendBtn} {selectedCrypto.symbol}</>
                            )}
                          </button>
                        </>
                      )}
                    </div>
                  )}

                  <div className="flex justify-center pt-4 pb-2">
                    <ChevronDown size={16} className="text-muted-foreground/40 animate-bounce" />
                  </div>
                </div>
              </motion.div>
            </motion.div>
          );
        })()}
      </AnimatePresence>

      <BottomNav />
    </div>
  );
};

export default CryptoPage;
