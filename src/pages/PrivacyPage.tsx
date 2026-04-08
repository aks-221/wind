import { useMemo } from "react";
import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useLanguageStore } from "@/stores/languageStore";

const PrivacyPage = () => {
  const navigate = useNavigate();
  const { language } = useLanguageStore();

  const content = useMemo(() => language === "fr" ? {
    pageTitle: "Politique de confidentialité",
    title: "Politique de confidentialité",
    intro: "WinD Digital Finance - WinD respecte la vie privée de ses utilisateurs et protège leurs données personnelles.",
    collectedTitle: "Données collectées",
    collected: ["Informations personnelles", "Informations de transaction", "Données de l'appareil", "Données d'utilisation"],
    usageTitle: "Utilisation des données",
    usage: ["Fournir les services WinD", "Améliorer l'expérience utilisateur", "Prévenir la fraude", "Respecter les obligations légales"],
    rightsTitle: "Vos droits",
    rightsText: "WinD ne vend pas les données personnelles des utilisateurs. Les utilisateurs peuvent accéder à leurs données, corriger leurs informations et demander la suppression de leur compte.",
    protectionTitle: "Protection des données",
    protectionText: "Nous utilisons des mesures de sécurité techniques et organisationnelles appropriées pour protéger vos données personnelles contre tout accès, modification, divulgation ou destruction non autorisés.",
    contactTitle: "Contact",
    contactText: "Pour toute question concernant cette politique de confidentialité, contactez-nous à privacy@windfinance.com",
  } : {
    pageTitle: "Privacy Policy",
    title: "Privacy Policy",
    intro: "WinD Digital Finance - WinD respects the privacy of its users and protects their personal data.",
    collectedTitle: "Data Collected",
    collected: ["Personal information", "Transaction information", "Device data", "Usage data"],
    usageTitle: "Data Usage",
    usage: ["Provide WinD services", "Improve user experience", "Prevent fraud", "Comply with legal obligations"],
    rightsTitle: "Your Rights",
    rightsText: "WinD does not sell users' personal data. Users can access their data, correct their information, and request the deletion of their account.",
    protectionTitle: "Data Protection",
    protectionText: "We use appropriate technical and organizational security measures to protect your personal data against unauthorized access, modification, disclosure, or destruction.",
    contactTitle: "Contact",
    contactText: "For any questions regarding this privacy policy, contact us at privacy@windfinance.com",
  }, [language]);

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
        <h1 className="text-lg font-heading font-bold text-foreground">{content.pageTitle}</h1>
      </motion.header>

      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="px-5 pb-8">
        <div className="bg-card border border-border rounded-xl p-6 space-y-4 text-sm">
          <div className="space-y-3">
            <h2 className="font-semibold text-foreground text-lg">{content.title}</h2>
            <p className="text-muted-foreground leading-relaxed">{content.intro}</p>

            <h3 className="font-semibold text-foreground mt-6">{content.collectedTitle}</h3>
            <div className="text-muted-foreground leading-relaxed space-y-1">
              {content.collected.map((item, i) => <p key={i}>• {item}</p>)}
            </div>

            <h3 className="font-semibold text-foreground mt-6">{content.usageTitle}</h3>
            <div className="text-muted-foreground leading-relaxed space-y-1">
              {content.usage.map((item, i) => <p key={i}>• {item}</p>)}
            </div>

            <h3 className="font-semibold text-foreground mt-6">{content.rightsTitle}</h3>
            <p className="text-muted-foreground leading-relaxed">{content.rightsText}</p>

            <h3 className="font-semibold text-foreground mt-6">{content.protectionTitle}</h3>
            <p className="text-muted-foreground leading-relaxed">{content.protectionText}</p>

            <h3 className="font-semibold text-foreground mt-6">{content.contactTitle}</h3>
            <p className="text-muted-foreground leading-relaxed">{content.contactText}</p>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default PrivacyPage;
