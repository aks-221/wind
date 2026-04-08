import { useMemo } from "react";
import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useLanguageStore } from "@/stores/languageStore";

const TermsPage = () => {
  const navigate = useNavigate();
  const { language } = useLanguageStore();

  const content = useMemo(() => language === "fr" ? {
    pageTitle: "Conditions Générales",
    title: "Conditions Générales d'Utilisation",
    intro: "WinD Digital Finance - Les présentes Conditions Générales d'Utilisation régissent l'utilisation du service WinD Mobile Money proposé par WinD Digital Finance.",
    servicesTitle: "Services proposés",
    servicesText: "Le service WinD permet : transfert d'argent, réception d'argent, paiement marchand, paiement QR code, recharge téléphonique, dépôt et retrait via agents, paiements de factures, portefeuille électronique.",
    accountTitle: "Compte utilisateur",
    accountText: "Chaque utilisateur possède un portefeuille électronique WinD accessible via l'application. L'accès au compte est protégé par un code PIN secret, un système de vérification OTP et des mécanismes de sécurité avancés.",
    limitsTitle: "Limites de transaction",
    limitsText: "Les limites peuvent dépendre du niveau d'identification KYC. Ces limites respectent les réglementations financières en vigueur.",
    securityTitle: "Sécurité",
    securityText: "L'utilisateur est responsable de la confidentialité de son code PIN, de la sécurité de son téléphone et des transactions validées avec son code.",
    terminationTitle: "Résiliation",
    terminationText: "L'utilisateur peut fermer son compte à tout moment. WinD peut également suspendre un compte en cas de fraude, activités illégales ou non-respect des conditions d'utilisation.",
  } : {
    pageTitle: "Terms & Conditions",
    title: "Terms of Use",
    intro: "WinD Digital Finance - These Terms of Use govern the use of the WinD Mobile Money service offered by WinD Digital Finance.",
    servicesTitle: "Services Offered",
    servicesText: "The WinD service enables: money transfers, money reception, merchant payments, QR code payments, phone top-ups, deposits and withdrawals via agents, bill payments, and electronic wallet.",
    accountTitle: "User Account",
    accountText: "Each user has a WinD electronic wallet accessible via the application. Account access is protected by a secret PIN code, an OTP verification system, and advanced security mechanisms.",
    limitsTitle: "Transaction Limits",
    limitsText: "Limits may depend on the KYC identification level. These limits comply with current financial regulations.",
    securityTitle: "Security",
    securityText: "The user is responsible for the confidentiality of their PIN code, the security of their phone, and transactions validated with their code.",
    terminationTitle: "Termination",
    terminationText: "The user can close their account at any time. WinD may also suspend an account in case of fraud, illegal activities, or non-compliance with the terms of use.",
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

            <h3 className="font-semibold text-foreground mt-6">{content.servicesTitle}</h3>
            <p className="text-muted-foreground leading-relaxed">{content.servicesText}</p>

            <h3 className="font-semibold text-foreground mt-6">{content.accountTitle}</h3>
            <p className="text-muted-foreground leading-relaxed">{content.accountText}</p>

            <h3 className="font-semibold text-foreground mt-6">{content.limitsTitle}</h3>
            <p className="text-muted-foreground leading-relaxed">{content.limitsText}</p>

            <h3 className="font-semibold text-foreground mt-6">{content.securityTitle}</h3>
            <p className="text-muted-foreground leading-relaxed">{content.securityText}</p>

            <h3 className="font-semibold text-foreground mt-6">{content.terminationTitle}</h3>
            <p className="text-muted-foreground leading-relaxed">{content.terminationText}</p>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default TermsPage;
