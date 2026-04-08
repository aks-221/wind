import { useState } from "react";
import { motion } from "framer-motion";
import { Bus, Train, MapPin, CreditCard, QrCode, Clock, ArrowRight, Ticket } from "lucide-react";
import { useNavigate } from "react-router-dom";
import ServicePageLayout from "@/components/ServicePageLayout";
import { useLanguageStore } from "@/stores/languageStore";
import { toast } from "sonner";
import { notifyTransport } from "@/stores/notificationStore";
import { useTicketStore } from "@/stores/ticketStore";

type TransportType = "bus" | "brt" | "ter";

const busRoutes = [
  { from: "Dakar", to: "Saint-Louis", price: 5000, duration: "5h" },
  { from: "Dakar", to: "Thiès", price: 1500, duration: "1h30" },
  { from: "Dakar", to: "Mbour", price: 2500, duration: "2h" },
  { from: "Dakar", to: "Kaolack", price: 3500, duration: "3h30" },
  { from: "Dakar", to: "Touba", price: 4000, duration: "4h30" },
  { from: "Dakar", to: "Ziguinchor", price: 8500, duration: "12h" },
];

const brtStations = [
  "Guédiawaye", "Parcelles Assainies", "Grand Médine", "Liberté 6", 
  "Point E", "UCAD", "Cheikh Anta Diop", "Petersen", "Dakar Plateau"
];

const terStations = [
  { name: "Dakar", code: "DKR" },
  { name: "Colobane", code: "CLB" },
  { name: "Hann", code: "HAN" },
  { name: "Thiaroye", code: "THR" },
  { name: "Pikine", code: "PKN" },
  { name: "Yeumbeul", code: "YMB" },
  { name: "Rufisque", code: "RFQ" },
  { name: "Bargny", code: "BRG" },
  { name: "Diamniadio", code: "DMD" },
  { name: "AIBD", code: "AIBD" },
];

const terPrices: Record<string, number> = {
  "DKR-AIBD": 2500,
  "DKR-DMD": 1500,
  "DKR-RFQ": 500,
  "DKR-PKN": 500,
  "DKR-YMB": 500,
  "DKR-THR": 500,
  "DKR-HAN": 500,
  "DKR-CLB": 500,
  "DKR-BRG": 1000,
  "DMD-AIBD": 1500,
  "RFQ-AIBD": 2000,
  "RFQ-DMD": 1000,
  "PKN-AIBD": 2000,
  "PKN-DMD": 1000,
  "BRG-AIBD": 1500,
  "BRG-DMD": 1000,
};

const TransportPage = () => {
  const { language } = useLanguageStore();
  const [transportType, setTransportType] = useState<TransportType>("bus");
  const [selectedBus, setSelectedBus] = useState<number | null>(null);
  const [brtFrom, setBrtFrom] = useState("");
  const [brtTo, setBrtTo] = useState("");
  const [terFrom, setTerFrom] = useState("");
  const [terTo, setTerTo] = useState("");
  const [showQR, setShowQR] = useState(false);
  const [ticketData, setTicketData] = useState<any>(null);

  const text = language === "fr" ? {
    title: "Transport",
    bus: "Bus interurbain",
    brt: "BRT Dakar",
    ter: "TER Dakar-AIBD",
    from: "Départ",
    to: "Arrivée",
    selectStation: "Sélectionner une gare",
    popularRoutes: "Trajets populaires",
    payTrip: "Payer le trajet",
    buyTicket: "Acheter le billet",
    price: "Prix",
    duration: "Durée",
    yourTicket: "Votre billet",
    scanQR: "Présentez ce QR à la gare",
    close: "Fermer",
  } : {
    title: "Transport",
    bus: "Intercity Bus",
    brt: "BRT Dakar",
    ter: "TER Dakar-AIBD",
    from: "Departure",
    to: "Arrival",
    selectStation: "Select station",
    popularRoutes: "Popular routes",
    payTrip: "Pay for trip",
    buyTicket: "Buy ticket",
    price: "Price",
    duration: "Duration",
    yourTicket: "Your ticket",
    scanQR: "Show this QR at the station",
    close: "Close",
  };

  const calculateTerPrice = () => {
    if (!terFrom || !terTo) return 0;
    const key1 = `${terFrom}-${terTo}`;
    const key2 = `${terTo}-${terFrom}`;
    return terPrices[key1] || terPrices[key2] || 500;
  };

  const navigate = useNavigate();
  const { addTicket } = useTicketStore();

  const handleBuyTicket = (type: string, details: any) => {
    const ticket = addTicket({
      type: type as "bus" | "brt" | "ter",
      from: details.from,
      to: details.to,
      price: details.price,
    });
    setTicketData({ ...ticket, ...details });
    setShowQR(true);
    notifyTransport(type, details.from, details.to, details.price);
    toast.success(language === "fr" ? "Billet acheté avec succès!" : "Ticket purchased successfully!");
  };

  return (
    <ServicePageLayout title={text.title} icon={Bus} iconColor="bg-primary/10 text-primary">
      <div className="space-y-6">
        {/* Ticket history link */}
        <button
          onClick={() => navigate("/tickets")}
          className="w-full flex items-center gap-3 p-3 rounded-xl border border-border bg-card hover:bg-accent/30 transition-colors"
        >
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
            <Ticket size={18} />
          </div>
          <span className="text-sm font-medium text-foreground flex-1 text-left">
            {language === "fr" ? "Mes billets" : "My tickets"}
          </span>
          <ArrowRight size={16} className="text-muted-foreground" />
        </button>

        {/* Transport type selector */}
        <div className="flex bg-muted rounded-xl p-1">
          {[
            { key: "bus" as TransportType, label: text.bus, icon: Bus },
            { key: "brt" as TransportType, label: text.brt, icon: Bus },
            { key: "ter" as TransportType, label: text.ter, icon: Train },
          ].map((t) => (
            <button
              key={t.key}
              onClick={() => setTransportType(t.key)}
              className={`flex-1 py-2.5 px-2 rounded-lg text-xs font-medium transition-all flex items-center justify-center gap-1 ${
                transportType === t.key ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
              }`}
            >
              <t.icon size={14} />
              <span className="hidden sm:inline">{t.label}</span>
              <span className="sm:hidden">{t.key.toUpperCase()}</span>
            </button>
          ))}
        </div>

        {/* BUS Section */}
        {transportType === "bus" && (
          <>
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-4 rounded-xl bg-accent/50 border border-primary/20"
            >
            <div className="flex items-center gap-2 mb-2">
                <MapPin size={16} className="text-primary" />
                <span className="text-sm font-medium text-foreground">
                  {language === "fr" ? "Dakar Dem Dikk" : "Dakar Dem Dikk"}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                {language === "fr" 
                  ? "Bus interurbains • Payez sans cash" 
                  : "Intercity buses • Pay cashless"}
              </p>
            </motion.div>

            <div>
              <h3 className="font-heading font-semibold text-foreground mb-3">{text.popularRoutes}</h3>
              <div className="space-y-2">
                {busRoutes.map((r, i) => (
                  <motion.button
                    key={i}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.08 }}
                    onClick={() => setSelectedBus(i)}
                    className={`w-full flex items-center gap-4 p-4 rounded-xl border transition-all ${
                      selectedBus === i ? "border-primary bg-accent/50" : "border-border bg-card"
                    }`}
                  >
                    <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                      <Bus size={18} />
                    </div>
                    <div className="flex-1 text-left">
                      <p className="text-sm font-medium text-foreground">{r.from} → {r.to}</p>
                      <p className="text-xs text-muted-foreground">{r.duration}</p>
                    </div>
                    <span className="text-sm font-bold text-foreground">{r.price.toLocaleString("fr-FR")} F</span>
                  </motion.button>
                ))}
              </div>
            </div>

            <button
              disabled={selectedBus === null}
              onClick={() => selectedBus !== null && handleBuyTicket("bus", busRoutes[selectedBus])}
              className="w-full py-4 rounded-xl gradient-primary text-primary-foreground font-semibold disabled:opacity-40 flex items-center justify-center gap-2"
            >
              <CreditCard size={18} />
              {text.payTrip}
            </button>
          </>
        )}

        {/* BRT Section */}
        {transportType === "brt" && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
            <div className="p-4 rounded-xl bg-green-500/10 border border-green-500/20">
              <div className="flex items-center gap-2 mb-2">
                <Bus size={16} className="text-green-600" />
                <span className="text-sm font-medium text-foreground">BRT Dakar</span>
              </div>
              <p className="text-xs text-muted-foreground">
                {language === "fr" 
                  ? "Ligne express Guédiawaye ↔ Dakar Plateau • 500 FCFA" 
                  : "Express line Guédiawaye ↔ Dakar Plateau • 500 FCFA"}
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">{text.from}</label>
                <select
                  value={brtFrom}
                  onChange={(e) => setBrtFrom(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-muted border-0 text-foreground text-sm focus:ring-2 focus:ring-primary outline-none"
                >
                  <option value="">{text.selectStation}</option>
                  {brtStations.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              <div className="flex justify-center">
                <ArrowRight size={20} className="text-muted-foreground rotate-90" />
              </div>

              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">{text.to}</label>
                <select
                  value={brtTo}
                  onChange={(e) => setBrtTo(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-muted border-0 text-foreground text-sm focus:ring-2 focus:ring-primary outline-none"
                >
                  <option value="">{text.selectStation}</option>
                  {brtStations.filter(s => s !== brtFrom).map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-card border border-border">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">{text.price}</span>
                <span className="text-xl font-bold text-foreground">500 F</span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {language === "fr" ? "Tarif unique toutes stations" : "Flat fare all stations"}
              </p>
            </div>

            <button
              disabled={!brtFrom || !brtTo}
              onClick={() => handleBuyTicket("brt", { from: brtFrom, to: brtTo, price: 500 })}
              className="w-full py-4 rounded-xl gradient-primary text-primary-foreground font-semibold disabled:opacity-40 flex items-center justify-center gap-2"
            >
              <QrCode size={18} />
              {text.buyTicket}
            </button>
          </motion.div>
        )}

        {/* TER Section */}
        {transportType === "ter" && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
            <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/20">
              <div className="flex items-center gap-2 mb-2">
                <Train size={16} className="text-blue-600" />
                <span className="text-sm font-medium text-foreground">Train Express Régional</span>
              </div>
              <p className="text-xs text-muted-foreground">
                {language === "fr" 
                  ? "Dakar ↔ AIBD • 500 à 2 500 FCFA selon trajet" 
                  : "Dakar ↔ AIBD • 500 to 2,500 FCFA depending on route"}
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">{text.from}</label>
                <select
                  value={terFrom}
                  onChange={(e) => setTerFrom(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-muted border-0 text-foreground text-sm focus:ring-2 focus:ring-primary outline-none"
                >
                  <option value="">{text.selectStation}</option>
                  {terStations.map((s) => (
                    <option key={s.code} value={s.code}>{s.name} ({s.code})</option>
                  ))}
                </select>
              </div>

              <div className="flex justify-center">
                <ArrowRight size={20} className="text-muted-foreground rotate-90" />
              </div>

              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">{text.to}</label>
                <select
                  value={terTo}
                  onChange={(e) => setTerTo(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-muted border-0 text-foreground text-sm focus:ring-2 focus:ring-primary outline-none"
                >
                  <option value="">{text.selectStation}</option>
                  {terStations.filter(s => s.code !== terFrom).map((s) => (
                    <option key={s.code} value={s.code}>{s.name} ({s.code})</option>
                  ))}
                </select>
              </div>
            </div>

            {terFrom && terTo && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-4 rounded-xl bg-card border border-border space-y-2"
              >
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">{text.price}</span>
                  <span className="text-xl font-bold text-foreground">{calculateTerPrice().toLocaleString("fr-FR")} F</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">{text.duration}</span>
                  <div className="flex items-center gap-1 text-sm text-foreground">
                    <Clock size={14} />
                    <span>~45 min</span>
                  </div>
                </div>
              </motion.div>
            )}

            <button
              disabled={!terFrom || !terTo}
              onClick={() => handleBuyTicket("ter", { 
                from: terStations.find(s => s.code === terFrom)?.name, 
                to: terStations.find(s => s.code === terTo)?.name,
                price: calculateTerPrice()
              })}
              className="w-full py-4 rounded-xl gradient-primary text-primary-foreground font-semibold disabled:opacity-40 flex items-center justify-center gap-2"
            >
              <QrCode size={18} />
              {text.buyTicket}
            </button>
          </motion.div>
        )}
      </div>

      {/* QR Ticket Modal */}
      {showQR && ticketData && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => setShowQR(false)}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-card rounded-2xl p-6 w-full max-w-sm border border-border shadow-xl"
          >
            <h3 className="text-lg font-bold text-foreground text-center mb-4">{text.yourTicket}</h3>
            
            <div className="bg-white rounded-xl p-6 mb-4">
              <div className="w-40 h-40 mx-auto bg-gradient-to-br from-primary/20 to-primary/5 rounded-lg flex items-center justify-center">
                <QrCode size={100} className="text-primary" />
              </div>
              <p className="text-center text-xs text-gray-500 mt-3">{ticketData.id}</p>
            </div>

            <div className="space-y-2 mb-4">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">{text.from}</span>
                <span className="font-medium text-foreground">{ticketData.from}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">{text.to}</span>
                <span className="font-medium text-foreground">{ticketData.to}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">{text.price}</span>
                <span className="font-bold text-primary">{ticketData.price?.toLocaleString("fr-FR")} F</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Date</span>
                <span className="font-medium text-foreground">{ticketData.date} - {ticketData.time}</span>
              </div>
            </div>

            <p className="text-xs text-center text-muted-foreground mb-4">{text.scanQR}</p>

            <button
              onClick={() => setShowQR(false)}
              className="w-full py-3 rounded-xl bg-muted text-foreground font-medium"
            >
              {text.close}
            </button>
          </motion.div>
        </motion.div>
      )}
    </ServicePageLayout>
  );
};

export default TransportPage;
