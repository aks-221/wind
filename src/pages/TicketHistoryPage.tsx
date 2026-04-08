import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Bus, Train, QrCode, Ticket, ArrowLeft, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useTicketStore, type Ticket as TicketType } from "@/stores/ticketStore";
import { useLanguageStore } from "@/stores/languageStore";

const typeIcon = { bus: Bus, brt: Bus, ter: Train };
const typeColor = { bus: "bg-primary/10 text-primary", brt: "bg-green-500/10 text-green-600", ter: "bg-blue-500/10 text-blue-600" };

const TicketHistoryPage = () => {
  const navigate = useNavigate();
  const { language } = useLanguageStore();
  const { tickets } = useTicketStore();
  const [selectedTicket, setSelectedTicket] = useState<TicketType | null>(null);

  const t = language === "fr" ? {
    title: "Mes billets",
    empty: "Aucun billet acheté",
    emptyDesc: "Vos billets de transport apparaîtront ici",
    from: "Départ",
    to: "Arrivée",
    price: "Prix",
    scanQR: "Présentez ce QR à la gare",
    close: "Fermer",
    buyNow: "Acheter un billet",
  } : {
    title: "My tickets",
    empty: "No tickets purchased",
    emptyDesc: "Your transport tickets will appear here",
    from: "Departure",
    to: "Arrival",
    price: "Price",
    scanQR: "Show this QR at the station",
    close: "Close",
    buyNow: "Buy a ticket",
  };

  return (
    <div className="min-h-screen bg-background max-w-md mx-auto">
      <motion.header
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center gap-3 px-5 pt-6 pb-4 sticky top-0 bg-background/80 backdrop-blur-lg z-40"
      >
        <button onClick={() => navigate(-1)} className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center">
          <ArrowLeft size={18} className="text-foreground" />
        </button>
        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
          <Ticket size={20} />
        </div>
        <h1 className="text-lg font-heading font-bold text-foreground">{t.title}</h1>
      </motion.header>

      <div className="px-5 pb-8">
        {tickets.length === 0 ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-16">
            <div className="w-20 h-20 rounded-2xl bg-muted flex items-center justify-center mx-auto mb-4">
              <Ticket size={32} className="text-muted-foreground" />
            </div>
            <p className="font-medium text-foreground">{t.empty}</p>
            <p className="text-sm text-muted-foreground mt-1">{t.emptyDesc}</p>
            <button
              onClick={() => navigate("/transport")}
              className="mt-6 px-6 py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm"
            >
              {t.buyNow}
            </button>
          </motion.div>
        ) : (
          <div className="space-y-3">
            {tickets.map((ticket, i) => {
              const Icon = typeIcon[ticket.type];
              const color = typeColor[ticket.type];
              return (
                <motion.button
                  key={ticket.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  onClick={() => setSelectedTicket(ticket)}
                  className="w-full flex items-center gap-4 p-4 rounded-xl border border-border bg-card hover:bg-accent/30 transition-colors"
                >
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color}`}>
                    <Icon size={20} />
                  </div>
                  <div className="flex-1 text-left">
                    <p className="text-sm font-semibold text-foreground">
                      {ticket.from} → {ticket.to}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {ticket.type.toUpperCase()} • {ticket.date} à {ticket.time}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-foreground">{ticket.price.toLocaleString("fr-FR")} F</p>
                    <p className="text-[10px] text-primary font-medium">{ticket.id}</p>
                  </div>
                </motion.button>
              );
            })}
          </div>
        )}
      </div>

      {/* QR Modal */}
      <AnimatePresence>
        {selectedTicket && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setSelectedTicket(null)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-card rounded-2xl p-6 w-full max-w-sm border border-border shadow-xl"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-foreground">{selectedTicket.type.toUpperCase()}</h3>
                <button onClick={() => setSelectedTicket(null)} className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">
                  <X size={16} className="text-muted-foreground" />
                </button>
              </div>

              <div className="bg-white rounded-xl p-6 mb-4">
                <div className="w-40 h-40 mx-auto bg-gradient-to-br from-primary/20 to-primary/5 rounded-lg flex items-center justify-center">
                  <QrCode size={100} className="text-primary" />
                </div>
                <p className="text-center text-xs text-gray-500 mt-3">{selectedTicket.id}</p>
              </div>

              <div className="space-y-2 mb-4">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">{t.from}</span>
                  <span className="font-medium text-foreground">{selectedTicket.from}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">{t.to}</span>
                  <span className="font-medium text-foreground">{selectedTicket.to}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">{t.price}</span>
                  <span className="font-bold text-primary">{selectedTicket.price.toLocaleString("fr-FR")} F</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Date</span>
                  <span className="font-medium text-foreground">{selectedTicket.date} - {selectedTicket.time}</span>
                </div>
              </div>

              <p className="text-xs text-center text-muted-foreground mb-4">{t.scanQR}</p>

              <button
                onClick={() => setSelectedTicket(null)}
                className="w-full py-3 rounded-xl bg-muted text-foreground font-medium"
              >
                {t.close}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default TicketHistoryPage;
