import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MapPin, Navigation, Phone, Clock, X, Loader2, Map } from "lucide-react";
import { useLanguageStore } from "@/stores/languageStore";

interface Agency {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  phone: string;
  hours: string;
  distance?: number;
}

const WIND_AGENCIES: Agency[] = [
  { id: "1", name: "WinD Plateau", address: "12 Av. Léopold Sédar Senghor, Dakar", lat: 14.6937, lng: -17.4441, phone: "+221 33 821 00 00", hours: "8h - 20h" },
  { id: "2", name: "WinD Médina", address: "Rue 23 x Corniche, Médina, Dakar", lat: 14.6867, lng: -17.4553, phone: "+221 33 822 11 11", hours: "8h - 19h" },
  { id: "3", name: "WinD Almadies", address: "Route des Almadies, Dakar", lat: 14.7445, lng: -17.5139, phone: "+221 33 820 22 22", hours: "9h - 21h" },
  { id: "4", name: "WinD Parcelles Assainies", address: "Unité 17, Parcelles Assainies", lat: 14.7635, lng: -17.4205, phone: "+221 33 835 33 33", hours: "8h - 18h" },
  { id: "5", name: "WinD Guédiawaye", address: "Avenue Lamine Guèye, Guédiawaye", lat: 14.7747, lng: -17.3937, phone: "+221 33 837 44 44", hours: "8h - 19h" },
  { id: "6", name: "WinD Rufisque", address: "Bd du Centenaire, Rufisque", lat: 14.7167, lng: -17.2667, phone: "+221 33 836 55 55", hours: "8h - 18h" },
  { id: "7", name: "WinD Thiès", address: "Avenue Caen, Thiès", lat: 14.7886, lng: -16.9260, phone: "+221 33 951 66 66", hours: "8h - 19h" },
  { id: "8", name: "WinD Saint-Louis", address: "Av. Jean Mermoz, Saint-Louis", lat: 16.0326, lng: -16.4818, phone: "+221 33 961 77 77", hours: "8h - 18h" },
  { id: "9", name: "WinD Kaolack", address: "Rue Faidherbe, Kaolack", lat: 14.1383, lng: -16.0758, phone: "+221 33 941 88 88", hours: "8h - 18h" },
  { id: "10", name: "WinD Ziguinchor", address: "Av. Émile Badiane, Ziguinchor", lat: 12.5681, lng: -16.2719, phone: "+221 33 991 99 99", hours: "8h - 17h" },
];

function haversineDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

const AgencyLocator = ({ isOpen, onClose }: Props) => {
  const { language } = useLanguageStore();
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [agencies, setAgencies] = useState<Agency[]>(WIND_AGENCIES);
  const [showMap, setShowMap] = useState(false);

  const t = language === "fr" ? {
    title: "Agences WinD", subtitle: "Trouvez l'agence la plus proche",
    locating: "Localisation en cours...", permissionDenied: "Permission GPS refusée.",
    unavailable: "Géolocalisation non disponible", distance: "km",
    getDirections: "Itinéraire", call: "Appeler", hours: "Horaires",
    nearest: "La plus proche", enableGPS: "Activer le GPS",
    showMap: "Voir la carte", showList: "Voir la liste",
  } : {
    title: "WinD Agencies", subtitle: "Find the nearest agency",
    locating: "Locating...", permissionDenied: "GPS permission denied.",
    unavailable: "Geolocation unavailable", distance: "km",
    getDirections: "Directions", call: "Call", hours: "Hours",
    nearest: "Nearest", enableGPS: "Enable GPS",
    showMap: "Show map", showList: "Show list",
  };

  const requestLocation = () => {
    if (!navigator.geolocation) { setError(t.unavailable); return; }
    setLoading(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const loc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserLocation(loc);
        const sorted = WIND_AGENCIES.map(a => ({
          ...a, distance: Math.round(haversineDistance(loc.lat, loc.lng, a.lat, a.lng) * 10) / 10,
        })).sort((a, b) => (a.distance ?? 999) - (b.distance ?? 999));
        setAgencies(sorted);
        setLoading(false);
      },
      (err) => { setError(err.code === 1 ? t.permissionDenied : t.unavailable); setLoading(false); },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  useEffect(() => {
    if (isOpen && !userLocation) requestLocation();
  }, [isOpen]);

  const [selectedAgency, setSelectedAgency] = useState<Agency | null>(null);
  const [travelMode, setTravelMode] = useState<"driving" | "walking" | "transit">("driving");

  const openDirections = (agency: Agency) => {
    const origin = userLocation ? `${userLocation.lat},${userLocation.lng}` : "";
    const modeMap = { driving: "driving", walking: "walking", transit: "transit" };
    window.open(`https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${agency.lat},${agency.lng}&travelmode=${modeMap[travelMode]}`, "_blank");
  };

  const estimateTime = (distKm: number) => {
    const speeds = { driving: 30, walking: 5, transit: 20 };
    const minutes = Math.round((distKm / speeds[travelMode]) * 60);
    if (minutes < 60) return `~${minutes} min`;
    return `~${Math.floor(minutes / 60)}h${minutes % 60 > 0 ? (minutes % 60) + "min" : ""}`;
  };

  const mapCenter = userLocation || { lat: 14.6937, lng: -17.4441 };
  const selectedOrNearest = selectedAgency || (userLocation ? agencies[0] : null);
  const mapUrl = selectedOrNearest && userLocation
    ? `https://maps.google.com/maps?saddr=${userLocation.lat},${userLocation.lng}&daddr=${selectedOrNearest.lat},${selectedOrNearest.lng}&output=embed`
    : `https://maps.google.com/maps?q=${mapCenter.lat},${mapCenter.lng}&z=10&output=embed`;

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-end justify-center"
        onClick={onClose}
      >
        <motion.div
          initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
          transition={{ type: "spring", damping: 25 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-md bg-background rounded-t-3xl max-h-[92vh] flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-5 pt-5 pb-3 border-b border-border">
            <div>
              <h2 className="font-heading font-bold text-foreground text-lg">{t.title}</h2>
              <p className="text-xs text-muted-foreground">{t.subtitle}</p>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => setShowMap(!showMap)}
                className="px-3 py-1.5 rounded-full bg-primary/10 text-primary text-xs font-medium flex items-center gap-1">
                <Map size={12} />
                {showMap ? t.showList : t.showMap}
              </button>
              <button onClick={onClose} className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">
                <X size={16} className="text-foreground" />
              </button>
            </div>
          </div>

          {/* Travel Mode Selector */}
          {userLocation && (
            <div className="flex items-center gap-2 px-5 pt-3">
              {([
                { mode: "driving" as const, label: "🚗", name: language === "fr" ? "Voiture" : "Drive" },
                { mode: "walking" as const, label: "🚶", name: language === "fr" ? "À pied" : "Walk" },
                { mode: "transit" as const, label: "🚌", name: language === "fr" ? "Transport" : "Transit" },
              ]).map(m => (
                <button key={m.mode} onClick={() => setTravelMode(m.mode)}
                  className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                    travelMode === m.mode ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                  }`}
                >
                  {m.label} {m.name}
                </button>
              ))}
            </div>
          )}

          {/* Map View */}
          {showMap && (
            <div className="w-full h-56 border-b border-border">
              <iframe
                src={mapUrl}
                width="100%" height="100%" style={{ border: 0 }}
                allowFullScreen loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                title="WinD Agencies Map"
              />
            </div>
          )}

          {/* Content */}
          <div className="overflow-y-auto flex-1 px-5 py-4 space-y-3 overscroll-contain">
            {loading && (
              <div className="flex items-center justify-center gap-2 py-8 text-muted-foreground">
                <Loader2 size={18} className="animate-spin" />
                <span className="text-sm">{t.locating}</span>
              </div>
            )}

            {error && (
              <div className="text-center py-6">
                <p className="text-sm text-destructive mb-3">{error}</p>
                <button onClick={requestLocation} className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium">
                  {t.enableGPS}
                </button>
              </div>
            )}

            {!loading && agencies.map((agency, i) => (
              <motion.div key={agency.id}
                initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className={`p-4 rounded-xl border transition-colors ${i === 0 && userLocation ? "bg-primary/5 border-primary/20" : "bg-card border-border"}`}
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${i === 0 && userLocation ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}>
                      <MapPin size={14} />
                    </div>
                    <div>
                      <p className="font-semibold text-foreground text-sm">{agency.name}</p>
                      {i === 0 && userLocation && (
                        <span className="text-[10px] font-bold text-primary uppercase">{t.nearest}</span>
                      )}
                    </div>
                  </div>
                  {agency.distance !== undefined && (
                    <div className="text-right">
                      <span className="text-xs font-bold text-primary bg-primary/10 px-2 py-1 rounded-full block mb-1">
                        {agency.distance} {t.distance}
                      </span>
                      <span className="text-[10px] text-muted-foreground">
                        {estimateTime(agency.distance)}
                      </span>
                    </div>
                  )}
                </div>
                <p className="text-xs text-muted-foreground mb-2 ml-10">{agency.address}</p>
                <div className="flex items-center gap-1 text-[10px] text-muted-foreground mb-3 ml-10">
                  <Clock size={10} />
                  <span>{t.hours}: {agency.hours}</span>
                </div>
                <div className="flex gap-2 ml-10">
                  <button onClick={() => openDirections(agency)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary/10 text-primary text-xs font-medium hover:bg-primary/20 transition-colors">
                    <Navigation size={12} /> {t.getDirections}
                  </button>
                  <a href={`tel:${agency.phone}`}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-muted text-foreground text-xs font-medium hover:bg-muted/80 transition-colors">
                    <Phone size={12} /> {t.call}
                  </a>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default AgencyLocator;
