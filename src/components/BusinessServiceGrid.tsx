import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useLanguageStore } from "@/stores/languageStore";
import {
  Banknote, Smartphone, Receipt, Ticket, Bot, PhoneCall,
  Users, BarChart3, ArrowLeftRight, Bitcoin
} from "lucide-react";

const SUPPORT_NUMBER = "tel:+221338001234";

interface ServiceItem {
  label: string;
  labelEn: string;
  icon: any;
  iconColor: string;
  iconBg: string;
  path: string;
  action?: "call";
}

const businessServices: ServiceItem[] = [
  { icon: Banknote, label: "Paiements", labelEn: "Payments", iconColor: "text-emerald-600 dark:text-emerald-400", iconBg: "bg-emerald-500/10", path: "/payments" },
  { icon: Smartphone, label: "Airtime", labelEn: "Airtime", iconColor: "text-blue-600 dark:text-blue-400", iconBg: "bg-blue-500/10", path: "/airtime" },
  { icon: Users, label: "Paie", labelEn: "Payroll", iconColor: "text-indigo-600 dark:text-indigo-400", iconBg: "bg-indigo-500/10", path: "/payroll" },
  { icon: Receipt, label: "Factures", labelEn: "Invoices", iconColor: "text-cyan-600 dark:text-cyan-400", iconBg: "bg-cyan-500/10", path: "/invoice" },
  { icon: BarChart3, label: "Comptabilité", labelEn: "Accounting", iconColor: "text-amber-600 dark:text-amber-400", iconBg: "bg-amber-500/10", path: "/accounting" },
  { icon: ArrowLeftRight, label: "Échange", labelEn: "Exchange", iconColor: "text-violet-600 dark:text-violet-400", iconBg: "bg-violet-500/10", path: "/exchange" },
  { icon: Bitcoin, label: "Crypto", labelEn: "Crypto", iconColor: "text-orange-600 dark:text-orange-400", iconBg: "bg-orange-500/10", path: "/crypto" },
  { icon: Ticket, label: "Tickets", labelEn: "Tickets", iconColor: "text-pink-600 dark:text-pink-400", iconBg: "bg-pink-500/10", path: "/tickets" },
  { icon: PhoneCall, label: "Support", labelEn: "Support", iconColor: "text-rose-600 dark:text-rose-400", iconBg: "bg-rose-500/10", path: SUPPORT_NUMBER, action: "call" },
  { icon: Bot, label: "IA Chat", labelEn: "AI Chat", iconColor: "text-purple-600 dark:text-purple-400", iconBg: "bg-purple-500/10", path: "/ai-chat" },
];

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.03 } },
};

const item = {
  hidden: { opacity: 0, y: 10, scale: 0.92 },
  show: { opacity: 1, y: 0, scale: 1 },
};

const BusinessServiceGrid = () => {
  const navigate = useNavigate();
  const { language } = useLanguageStore();

  const handleClick = (service: ServiceItem) => {
    if (service.action === "call") {
      window.location.href = service.path;
    } else {
      navigate(service.path);
    }
  };

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="grid grid-cols-5 gap-y-4 gap-x-2"
    >
      {businessServices.map((service) => (
        <motion.button
          key={service.label}
          variants={item}
          whileTap={{ scale: 0.88 }}
          whileHover={{ scale: 1.08, y: -3 }}
          onClick={() => handleClick(service)}
          className="flex flex-col items-center gap-1.5 group outline-none"
        >
          <motion.div
            whileHover={{
              boxShadow: "0 6px 20px -4px hsl(var(--primary) / 0.25)",
              rotate: [0, -3, 3, 0],
            }}
            transition={{ duration: 0.3 }}
            className={`w-[44px] h-[44px] rounded-2xl flex items-center justify-center ${service.iconBg} ${service.iconColor} transition-all duration-200 backdrop-blur-sm`}
          >
            <service.icon size={18} strokeWidth={1.7} />
          </motion.div>
          <span className="text-[9px] font-medium text-muted-foreground group-hover:text-foreground transition-colors leading-tight text-center">
            {language === "fr" ? service.label : service.labelEn}
          </span>
        </motion.button>
      ))}
    </motion.div>
  );
};

export default BusinessServiceGrid;
