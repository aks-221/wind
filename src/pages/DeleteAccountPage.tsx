import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, AlertTriangle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useLanguageStore } from "@/stores/languageStore";
import { useAuth } from "@/hooks/useAuth";

const DeleteAccountPage = () => {
  const navigate = useNavigate();
  const { t } = useLanguageStore();
  const { signOut } = useAuth();
  const [step, setStep] = useState<'warning' | 'confirm' | 'otp'>('warning');
  const [otp, setOtp] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDeleteRequest = async () => {
    setStep('otp');
    // Simulate sending OTP
  };

  const handleConfirmDelete = async () => {
    setIsDeleting(true);
    // Simulate account deletion
    setTimeout(async () => {
      await signOut();
      navigate('/auth');
    }, 2000);
  };

  return (
    <div className="min-h-screen bg-background max-w-md mx-auto">
      <motion.header
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center gap-3 px-5 pt-6 pb-4 sticky top-0 bg-background/80 backdrop-blur-lg z-40"
      >
        <button
          onClick={() => navigate(-1)}
          className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center"
        >
          <ArrowLeft size={18} className="text-foreground" />
        </button>
        <h1 className="text-lg font-heading font-bold text-foreground">
          {t('delete_account')}
        </h1>
      </motion.header>

      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="px-5 pb-8"
      >
        {step === 'warning' && (
          <div className="space-y-6">
            <div className="bg-destructive/10 border border-destructive/20 rounded-xl p-6 space-y-4">
              <div className="flex items-center gap-3">
                <AlertTriangle size={24} className="text-destructive flex-shrink-0" />
                <h2 className="font-semibold text-destructive">Attention</h2>
              </div>
              <div className="text-sm text-destructive/90 space-y-2">
                <p>La suppression de votre compte est définitive et irréversible.</p>
                <p>Cette action entraînera :</p>
                <ul className="list-disc list-inside space-y-1 ml-4">
                  <li>Fermeture définitive du portefeuille</li>
                  <li>Suppression de toutes vos données</li>
                  <li>Impossibilité de récupérer le compte</li>
                  <li>Perte de l'historique des transactions</li>
                </ul>
              </div>
            </div>

            <div className="bg-card border border-border rounded-xl p-6 space-y-4">
              <h3 className="font-semibold text-foreground">Avant de continuer</h3>
              <p className="text-sm text-muted-foreground">
                Assurez-vous d'avoir transféré tout solde restant et téléchargé vos relevés si nécessaire.
              </p>
            </div>

            <div className="space-y-3">
              <Button
                onClick={handleDeleteRequest}
                variant="destructive"
                className="w-full"
              >
                Continuer la suppression
              </Button>
              <Button
                onClick={() => navigate(-1)}
                variant="outline"
                className="w-full"
              >
                Annuler
              </Button>
            </div>
          </div>
        )}

        {step === 'otp' && (
          <div className="space-y-6">
            <div className="text-center">
              <h2 className="font-semibold text-foreground text-lg mb-2">
                Vérification requise
              </h2>
              <p className="text-sm text-muted-foreground">
                Entrez le code de vérification envoyé par SMS pour confirmer la suppression de votre compte.
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-foreground mb-2 block">
                  Code de vérification
                </label>
                <Input
                  type="text"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  placeholder="000000"
                  className="text-center text-lg"
                  maxLength={6}
                />
              </div>

              <Button
                onClick={handleConfirmDelete}
                variant="destructive"
                className="w-full"
                disabled={otp.length < 6 || isDeleting}
              >
                {isDeleting ? "Suppression en cours..." : "Confirmer la suppression"}
              </Button>

              <Button
                onClick={() => setStep('warning')}
                variant="outline"
                className="w-full"
                disabled={isDeleting}
              >
                Retour
              </Button>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
};

export default DeleteAccountPage;