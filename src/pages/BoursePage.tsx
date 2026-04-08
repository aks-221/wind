import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { TrendingUp, TrendingDown, ArrowLeft, X, BarChart3, Building2, Globe, Clock, Activity, MapPin } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useLanguageStore } from "@/stores/languageStore";
import BottomNav from "@/components/BottomNav";

interface StockData {
  name: string;
  symbol: string;
  price: number;
  change: number;
  changePercent: number;
  positive: boolean;
  sector: string;
  sectorEn: string;
  country: string;
  countryEn: string;
  logo: string;
  description: string;
  descriptionEn: string;
  marketCap: string;
  marketCapEn: string;
  volume: number;
  openPrice: number;
  highPrice: number;
  lowPrice: number;
  pe: string;
  yield: string;
  history: number[];
  historyLabels: string[];
}

const brvmStocks: StockData[] = [
  {
    name: "Sonatel", symbol: "SNTS", price: 21300, change: 170, changePercent: 0.8, positive: true,
    sector: "Télécommunications", sectorEn: "Telecommunications", country: "Sénégal", countryEn: "Senegal",
    logo: "https://upload.wikimedia.org/wikipedia/fr/thumb/6/6e/Sonatel_logo.svg/200px-Sonatel_logo.svg.png",
    description: "Leader des télécommunications au Sénégal. Filiale du Groupe Orange, Sonatel fournit des services de téléphonie mobile, Internet haut débit, data et solutions numériques. Présence dans plusieurs pays d'Afrique de l'Ouest.",
    descriptionEn: "Leading telecom company in Senegal. Orange Group subsidiary providing mobile telephony, broadband Internet, data and digital solutions. Operations across multiple West African countries.",
    marketCap: "3 400 Mds FCFA", marketCapEn: "3,400B FCFA", volume: 12450, openPrice: 21130, highPrice: 21400, lowPrice: 21050,
    pe: "14.2x", yield: "7.0%",
    history: [20800, 20950, 21100, 21050, 21200, 21150, 21300, 21250, 21350, 21300, 21180, 21300],
    historyLabels: ["Jan", "Fév", "Mar", "Avr", "Mai", "Jun", "Jul", "Aoû", "Sep", "Oct", "Nov", "Déc"],
  },
  {
    name: "Bank of Africa Sénégal", symbol: "BOAS", price: 3450, change: -7, changePercent: -0.2, positive: false,
    sector: "Banque", sectorEn: "Banking", country: "Sénégal", countryEn: "Senegal",
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/2/2a/Bank_of_Africa_logo.svg/200px-Bank_of_Africa_logo.svg.png",
    description: "Banque universelle au Sénégal, filiale du groupe Bank of Africa (BMCE Bank of Africa). Services bancaires aux particuliers et entreprises, crédit, comptes et financement.",
    descriptionEn: "Universal bank in Senegal, subsidiary of Bank of Africa group (BMCE Bank of Africa). Retail and corporate banking services, credit, accounts and financing.",
    marketCap: "180 Mds FCFA", marketCapEn: "180B FCFA", volume: 3200, openPrice: 3460, highPrice: 3480, lowPrice: 3420,
    pe: "8.5x", yield: "4.2%",
    history: [3300, 3350, 3400, 3380, 3420, 3450, 3430, 3460, 3440, 3470, 3460, 3450],
    historyLabels: ["Jan", "Fév", "Mar", "Avr", "Mai", "Jun", "Jul", "Aoû", "Sep", "Oct", "Nov", "Déc"],
  },
  {
    name: "TotalEnergies Marketing Sénégal", symbol: "TTLS", price: 1850, change: 20, changePercent: 1.1, positive: true,
    sector: "Énergie", sectorEn: "Energy", country: "Sénégal", countryEn: "Senegal",
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a3/TotalEnergies_logo.svg/200px-TotalEnergies_logo.svg.png",
    description: "Distribution de produits pétroliers au Sénégal. Stations-service, carburants, lubrifiants et produits spéciaux. Filiale de TotalEnergies.",
    descriptionEn: "Petroleum products distribution in Senegal. Service stations, fuels, lubricants and specialty products. TotalEnergies subsidiary.",
    marketCap: "95 Mds FCFA", marketCapEn: "95B FCFA", volume: 890, openPrice: 1830, highPrice: 1860, lowPrice: 1825,
    pe: "10.1x", yield: "6.2%",
    history: [1900, 1880, 1850, 1870, 1840, 1860, 1830, 1845, 1835, 1850, 1840, 1850],
    historyLabels: ["Jan", "Fév", "Mar", "Avr", "Mai", "Jun", "Jul", "Aoû", "Sep", "Oct", "Nov", "Déc"],
  },
  {
    name: "CBAO Attijariwafa Bank", symbol: "CBAO", price: 1950, change: 40, changePercent: 2.1, positive: true,
    sector: "Banque", sectorEn: "Banking", country: "Sénégal", countryEn: "Senegal",
    logo: "https://upload.wikimedia.org/wikipedia/fr/thumb/e/e6/Logo_Attijariwafa_Bank.svg/200px-Logo_Attijariwafa_Bank.svg.png",
    description: "Filiale sénégalaise du groupe marocain Attijariwafa Bank. Services bancaires complets pour particuliers et entreprises, banque digitale pour PME.",
    descriptionEn: "Senegalese subsidiary of Moroccan Attijariwafa Bank group. Full banking services for individuals and businesses, digital banking for SMEs.",
    marketCap: "450 Mds FCFA", marketCapEn: "450B FCFA", volume: 5600, openPrice: 1910, highPrice: 1960, lowPrice: 1905,
    pe: "9.2x", yield: "3.8%",
    history: [1780, 1800, 1830, 1850, 1840, 1870, 1890, 1880, 1910, 1920, 1935, 1950],
    historyLabels: ["Jan", "Fév", "Mar", "Avr", "Mai", "Jun", "Jul", "Aoû", "Sep", "Oct", "Nov", "Déc"],
  },
  {
    name: "Société Générale Sénégal", symbol: "SGBS", price: 12800, change: 150, changePercent: 1.2, positive: true,
    sector: "Banque", sectorEn: "Banking", country: "Sénégal", countryEn: "Senegal",
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/9/93/Soci%C3%A9t%C3%A9_G%C3%A9n%C3%A9rale.svg/200px-Soci%C3%A9t%C3%A9_G%C3%A9n%C3%A9rale.svg.png",
    description: "Filiale sénégalaise de la Société Générale. Services bancaires pour les particuliers, les entreprises et les professionnels au Sénégal.",
    descriptionEn: "Senegalese subsidiary of Société Générale. Banking services for individuals, businesses and professionals in Senegal.",
    marketCap: "720 Mds FCFA", marketCapEn: "720B FCFA", volume: 2800, openPrice: 12650, highPrice: 12900, lowPrice: 12600,
    pe: "10.5x", yield: "5.1%",
    history: [12200, 12300, 12400, 12350, 12500, 12450, 12600, 12550, 12700, 12650, 12750, 12800],
    historyLabels: ["Jan", "Fév", "Mar", "Avr", "Mai", "Jun", "Jul", "Aoû", "Sep", "Oct", "Nov", "Déc"],
  },
  {
    name: "Senelec", symbol: "SNLC", price: 2200, change: -15, changePercent: -0.7, positive: false,
    sector: "Énergie", sectorEn: "Energy", country: "Sénégal", countryEn: "Senegal",
    logo: "",
    description: "Société Nationale d'Électricité du Sénégal. Production, transport et distribution d'énergie électrique sur l'ensemble du territoire sénégalais.",
    descriptionEn: "National Electricity Company of Senegal. Production, transmission and distribution of electrical energy across the Senegalese territory.",
    marketCap: "310 Mds FCFA", marketCapEn: "310B FCFA", volume: 1200, openPrice: 2215, highPrice: 2240, lowPrice: 2185,
    pe: "9.0x", yield: "4.5%",
    history: [2100, 2120, 2150, 2180, 2160, 2200, 2190, 2210, 2195, 2220, 2210, 2200],
    historyLabels: ["Jan", "Fév", "Mar", "Avr", "Mai", "Jun", "Jul", "Aoû", "Sep", "Oct", "Nov", "Déc"],
  },
  {
    name: "SAR (Société Africaine de Raffinage)", symbol: "SAR", price: 4500, change: 35, changePercent: 0.8, positive: true,
    sector: "Énergie", sectorEn: "Energy", country: "Sénégal", countryEn: "Senegal",
    logo: "",
    description: "Seule raffinerie du Sénégal. Raffinage et distribution de produits pétroliers, carburants et gaz pour le marché sénégalais et sous-régional.",
    descriptionEn: "Only refinery in Senegal. Refining and distribution of petroleum products, fuels and gas for the Senegalese and sub-regional market.",
    marketCap: "185 Mds FCFA", marketCapEn: "185B FCFA", volume: 650, openPrice: 4465, highPrice: 4520, lowPrice: 4440,
    pe: "11.2x", yield: "3.8%",
    history: [4200, 4250, 4300, 4280, 4350, 4380, 4400, 4420, 4450, 4470, 4480, 4500],
    historyLabels: ["Jan", "Fév", "Mar", "Avr", "Mai", "Jun", "Jul", "Aoû", "Sep", "Oct", "Nov", "Déc"],
  },
  {
    name: "BICIS (BNP Paribas Sénégal)", symbol: "BICC", price: 8200, change: 80, changePercent: 1.0, positive: true,
    sector: "Banque", sectorEn: "Banking", country: "Sénégal", countryEn: "Senegal",
    logo: "",
    description: "Banque Internationale pour le Commerce et l'Industrie du Sénégal. Filiale de BNP Paribas, offrant des services bancaires complets.",
    descriptionEn: "International Bank for Commerce and Industry of Senegal. BNP Paribas subsidiary, offering full banking services.",
    marketCap: "420 Mds FCFA", marketCapEn: "420B FCFA", volume: 1900, openPrice: 8120, highPrice: 8250, lowPrice: 8100,
    pe: "8.8x", yield: "5.5%",
    history: [7800, 7850, 7900, 7950, 7980, 8000, 8050, 8080, 8100, 8130, 8170, 8200],
    historyLabels: ["Jan", "Fév", "Mar", "Avr", "Mai", "Jun", "Jul", "Aoû", "Sep", "Oct", "Nov", "Déc"],
  },
  {
    name: "CSPT (Dakar Dem Dikk)", symbol: "CSPT", price: 980, change: -8, changePercent: -0.8, positive: false,
    sector: "Transport", sectorEn: "Transport", country: "Sénégal", countryEn: "Senegal",
    logo: "",
    description: "Compagnie Sénégalaise de Transport Public. Exploitant du réseau de bus de Dakar et du transport interurbain.",
    descriptionEn: "Senegalese Public Transport Company. Operator of the Dakar bus network and intercity transport.",
    marketCap: "45 Mds FCFA", marketCapEn: "45B FCFA", volume: 300, openPrice: 988, highPrice: 995, lowPrice: 975,
    pe: "7.5x", yield: "2.0%",
    history: [950, 960, 970, 965, 975, 980, 978, 985, 982, 990, 985, 980],
    historyLabels: ["Jan", "Fév", "Mar", "Avr", "Mai", "Jun", "Jul", "Aoû", "Sep", "Oct", "Nov", "Déc"],
  },
  {
    name: "ICS (Industries Chimiques du Sénégal)", symbol: "ICS", price: 6700, change: 50, changePercent: 0.8, positive: true,
    sector: "Industrie", sectorEn: "Industry", country: "Sénégal", countryEn: "Senegal",
    logo: "",
    description: "Production d'engrais et d'acide phosphorique au Sénégal. Exploitation des gisements de phosphates et transformation chimique.",
    descriptionEn: "Fertilizer and phosphoric acid production in Senegal. Phosphate mining and chemical processing.",
    marketCap: "290 Mds FCFA", marketCapEn: "290B FCFA", volume: 780, openPrice: 6650, highPrice: 6750, lowPrice: 6620,
    pe: "12.0x", yield: "3.2%",
    history: [6300, 6350, 6400, 6420, 6480, 6500, 6520, 6560, 6600, 6640, 6670, 6700],
    historyLabels: ["Jan", "Fév", "Mar", "Avr", "Mai", "Jun", "Jul", "Aoû", "Sep", "Oct", "Nov", "Déc"],
  },
];

const sectorColors: Record<string, string> = {
  "Télécommunications": "bg-primary/10",
  "Telecommunications": "bg-primary/10",
  "Énergie": "bg-destructive/10",
  "Energy": "bg-destructive/10",
  "Banque": "bg-success/10",
  "Banking": "bg-success/10",
  "Industrie": "bg-secondary/20",
  "Industry": "bg-secondary/20",
  "Transport": "bg-accent/50",
};

const countryFlags: Record<string, string> = {
  "Sénégal": "🇸🇳", "Senegal": "🇸🇳",
};

type FilterType = "all" | "telecom" | "bank" | "energy" | "industry" | "transport";
type MarketTab = "actions" | "obligations" | "indices";
type ChartType = "candle" | "line";

const BoursePage = () => {
  const navigate = useNavigate();
  const { language } = useLanguageStore();
  const [selectedStock, setSelectedStock] = useState<StockData | null>(null);
  const [filter, setFilter] = useState<FilterType>("all");
  const [marketTab, setMarketTab] = useState<MarketTab>("actions");
  const [chartType, setChartType] = useState<ChartType>("candle");

  const t = useMemo(() => language === "fr" ? {
    title: "Bourse BRVM",
    subtitle: "Entreprises sénégalaises cotées à la BRVM",
    composite: "BRVM Composite",
    compositeDesc: "Indice principal du marché ouest-africain",
    brvm30: "BRVM 30",
    all: "🇸🇳 Tout",
    telecom: "📡 Télécom",
    bank: "🏦 Banque",
    energy: "⚡ Énergie",
    industry: "🏭 Industrie",
    transport: "🚌 Transport",
    actions: "Actions",
    obligations: "Obligations",
    indices: "Indices",
    price: "Prix",
    change: "Variation",
    volume: "Volume",
    marketCap: "Capitalisation",
    openPrice: "Ouverture",
    highLow: "Haut / Bas",
    pe: "P/E Ratio",
    yieldLabel: "Rendement",
    sector: "Secteur",
    country: "Pays",
    about: "À propos",
    marketData: "Données de marché",
    companyInfo: "Informations entreprise",
    priceHistory: "Évolution du prix",
    presence: "Présence régionale UEMOA",
  } : {
    title: "BRVM Stock Market",
    subtitle: "Senegalese companies listed on the BRVM",
    composite: "BRVM Composite",
    compositeDesc: "Main index of the West African market",
    brvm30: "BRVM 30",
    all: "🇸🇳 All",
    telecom: "📡 Telecom",
    bank: "🏦 Banking",
    energy: "⚡ Energy",
    industry: "🏭 Industry",
    transport: "🚌 Transport",
    actions: "Stocks",
    obligations: "Bonds",
    indices: "Indices",
    price: "Price",
    change: "Change",
    volume: "Volume",
    marketCap: "Market Cap",
    openPrice: "Open",
    highLow: "High / Low",
    pe: "P/E Ratio",
    yieldLabel: "Yield",
    sector: "Sector",
    country: "Country",
    about: "About",
    marketData: "Market Data",
    companyInfo: "Company Information",
    priceHistory: "Price History",
    presence: "WAEMU regional presence",
  }, [language]);

  const compositeValue = 276.02;
  const compositeChange = 1.25;
  const brvm30Value = 139.45;
  const brvm30Change = 0.92;

  const filteredStocks = useMemo(() => {
    switch (filter) {
      case "telecom": return brvmStocks.filter(s => s.sector === "Télécommunications");
      case "bank": return brvmStocks.filter(s => s.sector === "Banque");
      case "energy": return brvmStocks.filter(s => s.sector === "Énergie");
      case "industry": return brvmStocks.filter(s => s.sector === "Industrie");
      case "transport": return brvmStocks.filter(s => s.sector === "Transport");
      default: return brvmStocks;
    }
  }, [filter]);

  const obligations = [
    { name: "État du Sénégal 6.5% 2030", yield: "6.50%", maturity: "2030", type: language === "fr" ? "Obligation d'État" : "Government Bond" },
    { name: "État du Sénégal 6.0% 2028", yield: "6.00%", maturity: "2028", type: language === "fr" ? "Obligation d'État" : "Government Bond" },
    { name: "BOAD 5.75% 2029", yield: "5.75%", maturity: "2029", type: language === "fr" ? "Obligation régionale" : "Regional Bond" },
    { name: "Port Autonome de Dakar 7.0% 2031", yield: "7.00%", maturity: "2031", type: language === "fr" ? "Obligation corporate" : "Corporate Bond" },
  ];

  const indices = [
    { name: "BRVM Composite", value: compositeValue, change: compositeChange },
    { name: "BRVM 30", value: brvm30Value, change: brvm30Change },
    { name: "BRVM Prestige", value: 112.45, change: 0.65 },
  ];

  const renderLineChart = (history: number[], positive: boolean, height = 100) => {
    const max = Math.max(...history);
    const min = Math.min(...history);
    const range = max - min || 1;
    const barWidth = 100 / history.length;
    const color = positive ? "hsl(var(--success))" : "hsl(var(--destructive))";

    return (
      <svg viewBox="0 0 100 100" className="w-full" style={{ height }} preserveAspectRatio="none">
        <defs>
          <linearGradient id="lineGradUp" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="hsl(var(--success))" stopOpacity="0.3" />
            <stop offset="100%" stopColor="hsl(var(--success))" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="lineGradDown" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="hsl(var(--destructive))" stopOpacity="0.3" />
            <stop offset="100%" stopColor="hsl(var(--destructive))" stopOpacity="0" />
          </linearGradient>
        </defs>
        <polygon
          points={`0,100 ${history.map((val, i) => `${i * barWidth + barWidth / 2},${100 - ((val - min) / range) * 100}`).join(" ")} 100,100`}
          fill={positive ? "url(#lineGradUp)" : "url(#lineGradDown)"}
        />
        <polyline
          points={history.map((val, i) => `${i * barWidth + barWidth / 2},${100 - ((val - min) / range) * 100}`).join(" ")}
          fill="none"
          stroke={color}
          strokeWidth="1.5"
          vectorEffect="non-scaling-stroke"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <circle
          cx={((history.length - 1) * barWidth + barWidth / 2)}
          cy={100 - ((history[history.length - 1] - min) / range) * 100}
          r="2"
          fill={color}
        />
      </svg>
    );
  };



  const renderCandlestickChart = (history: number[], positive: boolean, height = 100) => {
    const max = Math.max(...history);
    const min = Math.min(...history);
    const range = max - min || 1;
    const barWidth = 100 / history.length;

    return (
      <svg viewBox="0 0 100 100" className="w-full" style={{ height }} preserveAspectRatio="none">
        <defs>
          <linearGradient id="candleUp" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="hsl(var(--success))" stopOpacity="0.35" />
            <stop offset="100%" stopColor="hsl(var(--success))" stopOpacity="0.02" />
          </linearGradient>
          <linearGradient id="candleDown" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="hsl(var(--destructive))" stopOpacity="0.35" />
            <stop offset="100%" stopColor="hsl(var(--destructive))" stopOpacity="0.02" />
          </linearGradient>
          <filter id="glow">
            <feGaussianBlur stdDeviation="1" result="coloredBlur"/>
            <feMerge><feMergeNode in="coloredBlur"/><feMergeNode in="SourceGraphic"/></feMerge>
          </filter>
        </defs>
        {/* Subtle grid */}
        {[0.2, 0.4, 0.6, 0.8].map(pct => (
          <line key={pct} x1="0" x2="100" y1={pct * 100} y2={pct * 100} stroke="hsl(var(--border))" strokeWidth="0.2" strokeDasharray="2,2" vectorEffect="non-scaling-stroke" />
        ))}
        {/* Candlestick bars with rounded corners */}
        {history.map((val, i) => {
          const prev = i > 0 ? history[i - 1] : val;
          const isUp = val >= prev;
          const openY = 100 - ((prev - min) / range) * 100;
          const closeY = 100 - ((val - min) / range) * 100;
          const topY = Math.min(openY, closeY);
          const bodyH = Math.max(Math.abs(openY - closeY), 2);
          const wickHigh = Math.min(topY, 100 - ((Math.max(val, prev) * 1.001 - min) / range) * 100);
          const wickLow = Math.max(topY + bodyH, 100 - ((Math.min(val, prev) * 0.999 - min) / range) * 100);
          const x = i * barWidth + barWidth * 0.15;
          const w = barWidth * 0.7;
          const color = isUp ? "hsl(var(--success))" : "hsl(var(--destructive))";

          return (
            <g key={i}>
              <line x1={i * barWidth + barWidth / 2} x2={i * barWidth + barWidth / 2} y1={wickHigh} y2={wickLow} stroke={color} strokeWidth="0.6" vectorEffect="non-scaling-stroke" opacity="0.7" />
              <rect x={x} y={topY} width={w} height={bodyH} fill={color} rx="0.5" opacity={0.9} />
            </g>
          );
        })}
        {/* Smooth trend line */}
        <polyline
          points={history.map((val, i) => `${i * barWidth + barWidth / 2},${100 - ((val - min) / range) * 100}`).join(" ")}
          fill="none"
          stroke={positive ? "hsl(var(--success))" : "hsl(var(--destructive))"}
          strokeWidth="1.2"
          vectorEffect="non-scaling-stroke"
          opacity="0.6"
          filter="url(#glow)"
          strokeLinejoin="round"
        />
        {/* Area fill */}
        <polygon
          points={`0,100 ${history.map((val, i) => `${i * barWidth + barWidth / 2},${100 - ((val - min) / range) * 100}`).join(" ")} 100,100`}
          fill={positive ? "url(#candleUp)" : "url(#candleDown)"}
        />
        {/* Current price dot */}
        <circle
          cx={((history.length - 1) * barWidth + barWidth / 2)}
          cy={100 - ((history[history.length - 1] - min) / range) * 100}
          r="1.5"
          fill={positive ? "hsl(var(--success))" : "hsl(var(--destructive))"}
          filter="url(#glow)"
        />
      </svg>
    );
  };

  const locale = language === "fr" ? "fr-FR" : "en-US";

  return (
    <div className="min-h-screen bg-background max-w-md mx-auto pb-24">
      {/* Header */}
      <div className="px-5 pt-6 pb-4 sticky top-0 bg-background/95 backdrop-blur-lg z-40 border-b border-border/50">
        <div className="flex items-center gap-3 mb-4">
          <button onClick={() => navigate("/")} className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center">
            <ArrowLeft size={18} className="text-foreground" />
          </button>
          <div>
            <h1 className="text-lg font-heading font-bold text-foreground">{t.title}</h1>
            <p className="text-[10px] text-muted-foreground">{t.subtitle}</p>
          </div>
        </div>

        {/* Indices */}
        <div className="grid grid-cols-2 gap-2 mb-4">
          <div className="p-3 rounded-xl bg-card border border-border">
            <p className="text-[10px] text-muted-foreground mb-1">{t.composite}</p>
            <p className="text-lg font-heading font-bold text-foreground">{compositeValue}</p>
            <span className="text-xs font-medium text-success flex items-center gap-1">
              <TrendingUp size={12} /> +{compositeChange}%
            </span>
          </div>
          <div className="p-3 rounded-xl bg-card border border-border">
            <p className="text-[10px] text-muted-foreground mb-1">{t.brvm30}</p>
            <p className="text-lg font-heading font-bold text-foreground">{brvm30Value}</p>
            <span className="text-xs font-medium text-success flex items-center gap-1">
              <TrendingUp size={12} /> +{brvm30Change}%
            </span>
          </div>
        </div>

        {/* Market Tabs */}
        <div className="flex gap-1 mb-3">
          {(["actions", "obligations", "indices"] as MarketTab[]).map(mt => (
            <button
              key={mt}
              onClick={() => setMarketTab(mt)}
              className={`flex-1 py-2 rounded-lg text-[11px] font-semibold transition-colors ${
                marketTab === mt ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
              }`}
            >
              {t[mt]}
            </button>
          ))}
        </div>

        {/* Filters (for actions tab) */}
        {marketTab === "actions" && (
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
            {(["all", "telecom", "bank", "energy", "industry", "transport"] as FilterType[]).map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1.5 rounded-lg text-[10px] font-medium whitespace-nowrap transition-colors ${
                  filter === f ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                }`}
              >
                {t[f]}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Stock List (Actions) */}
      {marketTab === "actions" && (
      <div className="px-5 space-y-2.5 mt-4">
        {filteredStocks.map((stock, i) => {
          const sector = language === "fr" ? stock.sector : stock.sectorEn;
          const country = language === "fr" ? stock.country : stock.countryEn;
          const flag = countryFlags[stock.country] || "";
          return (
            <motion.button
              key={stock.symbol}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03 }}
              onClick={() => setSelectedStock(stock)}
              className="w-full flex items-center gap-3 p-4 rounded-2xl bg-card border border-border/60 hover:border-primary/20 hover:shadow-md transition-all text-left group"
            >
              <div className={`w-11 h-11 rounded-xl ${sectorColors[sector] || "bg-muted"} flex items-center justify-center overflow-hidden ring-1 ring-border/30`}>
                {stock.logo ? (
                  <img src={stock.logo} alt={stock.name} className="w-7 h-7 rounded object-contain"
                    onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; (e.target as HTMLImageElement).parentElement!.innerHTML = `<span class="text-xs font-bold">${stock.symbol.slice(0, 2)}</span>`; }} />
                ) : (
                  <span className="text-xs font-bold text-foreground">{stock.symbol.slice(0, 2)}</span>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[13px] font-semibold text-foreground truncate group-hover:text-primary transition-colors">{stock.name}</p>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="text-[9px] px-1.5 py-0.5 rounded-md bg-muted text-muted-foreground font-mono">{stock.symbol}</span>
                  <span className="text-[9px] text-muted-foreground">{flag} {country}</span>
                </div>
              </div>
              {/* Mini sparkline */}
              <div className="w-16 h-10 flex-shrink-0 opacity-80 group-hover:opacity-100 transition-opacity">
                {renderCandlestickChart(stock.history.slice(-6), stock.positive, 40)}
              </div>
              <div className="text-right flex-shrink-0 ml-1">
                <p className="text-[13px] font-bold text-foreground">{stock.price.toLocaleString(locale)} <span className="text-[10px] font-normal text-muted-foreground">F</span></p>
                <div className={`flex items-center gap-1 justify-end ${stock.positive ? "text-success" : "text-destructive"}`}>
                  {stock.positive ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
                  <span className="text-[11px] font-semibold">{stock.positive ? "+" : ""}{stock.changePercent}%</span>
                </div>
              </div>
            </motion.button>
          );
        })}
      </div>
      )}

      {/* Obligations */}
      {marketTab === "obligations" && (
        <div className="px-5 space-y-2 mt-4">
          {obligations.map((bond, i) => (
            <motion.div
              key={bond.name}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="p-4 rounded-xl bg-card border border-border"
            >
              <p className="text-sm font-semibold text-foreground">{bond.name}</p>
              <div className="flex items-center gap-3 mt-2">
                <span className="text-[10px] px-2 py-1 rounded-full bg-muted text-muted-foreground">{bond.type}</span>
                <span className="text-xs text-success font-medium">{bond.yield}</span>
                <span className="text-xs text-muted-foreground">{language === "fr" ? "Échéance" : "Maturity"}: {bond.maturity}</span>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Indices */}
      {marketTab === "indices" && (
        <div className="px-5 space-y-2 mt-4">
          {indices.map((idx, i) => (
            <motion.div
              key={idx.name}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="p-4 rounded-xl bg-card border border-border flex justify-between items-center"
            >
              <div>
                <p className="text-sm font-semibold text-foreground">{idx.name}</p>
                <span className="text-[10px] text-muted-foreground">{language === "fr" ? "Indice BRVM" : "BRVM Index"}</span>
              </div>
              <div className="text-right">
                <p className="text-lg font-heading font-bold text-foreground">{idx.value}</p>
                <span className="text-xs font-medium text-success flex items-center gap-1 justify-end">
                  <TrendingUp size={12} /> +{idx.change}%
                </span>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Stock Detail Modal */}
      <AnimatePresence>
        {selectedStock && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/50 flex items-end justify-center"
            onClick={() => setSelectedStock(null)}
          >
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-card rounded-t-3xl max-h-[92vh] flex flex-col"
            >
              <div className="flex justify-center pt-3 pb-1 flex-shrink-0">
                <div className="w-10 h-1 rounded-full bg-muted-foreground/30" />
              </div>

              <div className="overflow-y-auto flex-1 px-6 pb-8 overscroll-contain">
                {/* Section 1 — Header & Price */}
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className={`w-12 h-12 rounded-xl ${sectorColors[language === "fr" ? selectedStock.sector : selectedStock.sectorEn] || "bg-muted"} flex items-center justify-center overflow-hidden`}>
                      {selectedStock.logo ? (
                        <img src={selectedStock.logo} alt={selectedStock.name} className="w-9 h-9 object-contain" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                      ) : (
                        <span className="text-base font-bold text-foreground">{selectedStock.symbol.slice(0, 2)}</span>
                      )}
                    </div>
                    <div>
                      <h3 className="font-heading font-bold text-foreground text-sm">{selectedStock.name}</h3>
                      <p className="text-xs text-muted-foreground">{selectedStock.symbol} • {countryFlags[selectedStock.country]} {language === "fr" ? selectedStock.country : selectedStock.countryEn}</p>
                    </div>
                  </div>
                  <button onClick={() => setSelectedStock(null)} className="w-9 h-9 rounded-full bg-muted flex items-center justify-center">
                    <X size={16} className="text-foreground" />
                  </button>
                </div>

                {/* Price card */}
                <div className="p-4 rounded-xl bg-muted/50 border border-border mb-4">
                  <p className="text-2xl font-heading font-bold text-foreground">{selectedStock.price.toLocaleString(locale)} FCFA</p>
                  <div className={`flex items-center gap-2 mt-1 ${selectedStock.positive ? "text-success" : "text-destructive"}`}>
                    {selectedStock.positive ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                    <span className="text-sm font-medium">
                      {selectedStock.positive ? "+" : ""}{selectedStock.change.toLocaleString(locale)} ({selectedStock.positive ? "+" : ""}{selectedStock.changePercent}%)
                    </span>
                  </div>
                </div>

                {/* Chart */}
                <div className="mb-5">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <BarChart3 size={14} className="text-primary" />
                      <span className="text-xs font-semibold text-foreground">{t.priceHistory}</span>
                    </div>
                    <div className="flex bg-muted rounded-lg p-0.5">
                      <button onClick={() => setChartType("candle")} className={`px-2.5 py-1 rounded-md text-[10px] font-medium transition-colors ${chartType === "candle" ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}>
                        {language === "fr" ? "Chandeliers" : "Candlestick"}
                      </button>
                      <button onClick={() => setChartType("line")} className={`px-2.5 py-1 rounded-md text-[10px] font-medium transition-colors ${chartType === "line" ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}>
                        {language === "fr" ? "Courbe" : "Line"}
                      </button>
                    </div>
                  </div>
                  <div className="rounded-xl bg-muted/50 border border-border p-3">
                    {chartType === "candle"
                      ? renderCandlestickChart(selectedStock.history, selectedStock.positive, 140)
                      : renderLineChart(selectedStock.history, selectedStock.positive, 140)
                    }
                    <div className="flex justify-between mt-1">
                      {selectedStock.historyLabels.filter((_, i) => i % 3 === 0).map((label, i) => (
                        <span key={i} className="text-[8px] text-muted-foreground">{label}</span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Section 2 — Market Data */}
                <div className="mb-5">
                  <div className="flex items-center gap-2 mb-2">
                    <Activity size={14} className="text-primary" />
                    <span className="text-xs font-semibold text-foreground">{t.marketData}</span>
                  </div>
                  <div className="rounded-xl bg-muted/50 border border-border divide-y divide-border">
                    {[
                      [t.volume, selectedStock.volume.toLocaleString(locale)],
                      [t.marketCap, language === "fr" ? selectedStock.marketCap : selectedStock.marketCapEn],
                      [t.openPrice, `${selectedStock.openPrice.toLocaleString(locale)} F`],
                      [t.highLow, `${selectedStock.highPrice.toLocaleString(locale)} / ${selectedStock.lowPrice.toLocaleString(locale)} F`],
                      [t.pe, selectedStock.pe],
                      [t.yieldLabel, selectedStock.yield],
                    ].map(([label, value], i) => (
                      <div key={i} className="flex justify-between items-center px-3 py-2.5">
                        <span className="text-xs text-muted-foreground">{label}</span>
                        <span className="text-xs font-medium text-foreground">{value}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Section 3 — Company Info */}
                <div className="mb-5">
                  <div className="flex items-center gap-2 mb-2">
                    <Building2 size={14} className="text-primary" />
                    <span className="text-xs font-semibold text-foreground">{t.companyInfo}</span>
                  </div>
                  <div className="rounded-xl bg-muted/50 border border-border p-3 space-y-3">
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {language === "fr" ? selectedStock.description : selectedStock.descriptionEn}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <span className="text-[10px] px-2 py-1 rounded-full bg-primary/10 text-primary font-medium">
                        {language === "fr" ? selectedStock.sector : selectedStock.sectorEn}
                      </span>
                      <span className="text-[10px] px-2 py-1 rounded-full bg-muted text-muted-foreground font-medium flex items-center gap-1">
                        <MapPin size={8} /> {countryFlags[selectedStock.country]} {language === "fr" ? selectedStock.country : selectedStock.countryEn}
                      </span>
                      <span className="text-[10px] px-2 py-1 rounded-full bg-accent/50 text-foreground font-medium flex items-center gap-1">
                        <Globe size={8} /> {t.presence}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <BottomNav />
    </div>
  );
};

export default BoursePage;
