import { create } from 'zustand';
import { persist } from 'zustand/middleware';

type Language = 'fr' | 'en';

interface LanguageStore {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const translations: Record<Language, Record<string, string>> = {
  fr: {
    // Profile/Settings
    'profile': 'Profil',
    'personal_info': 'Informations personnelles',
    'security': 'Sécurité',
    'connected_devices': 'Appareils connectés',
    'notifications': 'Notifications',
    'language': 'Langue',
    'help_support': 'Aide & Support',
    'logout': 'Se déconnecter',
    'dark_mode': 'Mode sombre',
    'enabled': 'Activé',
    'disabled': 'Désactivé',

    // Dashboards
    'agent_dashboard': 'Tableau de bord Agent',
    'supermarket_dashboard': 'Tableau de bord Supermarché',
    'restaurant_dashboard': 'Tableau de bord Restaurant',
    'payroll': 'Système de paie',
    
    // Personal Info
    'full_name': 'Nom complet',
    'phone_number': 'Numéro de téléphone',
    'email_address': 'Adresse email',
    'kyc_status': 'Statut de vérification',
    'verified': 'Vérifié',
    'not_verified': 'Non vérifié',
    'address': 'Adresse',
    
    // Security
    'change_pin': 'Changer le code PIN',
    'change_pin_desc': 'Modifiez votre code d\'accès',
    'biometrics': 'Biométrie',
    'biometrics_desc': 'Empreinte digitale / Face ID',
    'two_factor': 'Authentification à deux facteurs',
    'two_factor_desc': 'Sécurité renforcée avec SMS',
    'hide_balance': 'Masquer le solde',
    'hide_balance_desc': 'Au lancement de l\'app',
    'auto_lock': 'Verrouillage automatique',
    'auto_lock_desc': 'Après 5 minutes d\'inactivité',
    
    // Devices
    'current_device': 'Actuel',
    'last_seen': 'Dernière connexion',
    'remove': 'Retirer',
    'block': 'Bloquer',
    'active_now': 'Actif maintenant',
    
    // Notifications
    'push_notifications': 'Notifications push',
    'sms_notifications': 'Notifications SMS',
    'email_notifications': 'Notifications email',
    'transaction_alerts': 'Alertes de transaction',
    'promo_offers': 'Offres promotionnelles',
    'security_alerts': 'Alertes de sécurité',
    
    // Help & Support
    'ai_assistant': 'Assistant IA',
    'faq': 'Questions fréquentes',
    'contact_support': 'Contacter le support',
    
    // Legal
    'terms_conditions': 'Conditions générales',
    'privacy_policy': 'Politique de confidentialité',
    'delete_account': 'Supprimer mon compte',
    'version': 'WinD v1.0.0',
    
    // Common
    'back': 'Retour',
    'save': 'Enregistrer',
    'cancel': 'Annuler',
    'continue': 'Continuer',
    'confirm': 'Confirmer',
    'close': 'Fermer',
    'search': 'Rechercher',
    'loading': 'Chargement...',
    'error': 'Erreur',
    'success': 'Succès',
    'retry': 'Réessayer',
    'no_data': 'Aucune donnée',
    'see_all': 'Voir tout',
    'amount': 'Montant',
    'date': 'Date',
    'status': 'Statut',
    'details': 'Détails',
    'share': 'Partager',
    'copy': 'Copier',
    'download': 'Télécharger',

    // Navigation
    'home': 'Accueil',
    'bourse': 'Bourse',

    // Services
    'payments': 'Paiements',
    'airtime': 'Airtime',
    'bank': 'Banque',
    'rewards': 'Récompenses',
    'vault': 'Coffre',
    'transport': 'Transport',
    'crypto': 'Crypto',
    'exchange': 'Échange',
    'history': 'Historique',

    // Actions
    'send': 'Envoyer',
    'receive': 'Recevoir',
    'collect': 'Encaisser',
    'scan': 'Scanner',
    'pay': 'Payer',
    'deposit': 'Dépôt',
    'withdraw': 'Retirer',
    'convert': 'Convertir',
    'export': 'Exporter',
    'export_pdf': 'Exporter PDF',

    // Balance
    'available_balance': 'Solde disponible',
    'total_balance': 'Solde total',
    'hide_show_balance': 'Masquer / Afficher le solde',

    // Transactions
    'recent_transactions': 'Transactions récentes',
    'no_transactions': 'Aucune transaction',
    'all': 'Tout',
    'sent': 'Envois',
    'received': 'Reçus',
    'bills': 'Factures',
    'week': 'Semaine',
    'month': 'Mois',
    'year': 'Année',
    'statistics': 'Statistiques',
    'total_volume': 'Volume total',
    'avg_transaction': 'Moy. transaction',

    // Agent
    'clients_served': 'Clients servis',
    'commission': 'Commission (2%)',
    'daily_commission': 'Commission journalière',
    'weekly_commission': 'Commission hebdomadaire',
    'monthly_commission': 'Commission mensuelle',
    'total_commission': 'Commission totale',
    'top_clients': 'Meilleurs clients',
    'search_clients': 'Rechercher un client...',
    'generate_report': 'Générer un rapport',
    'today_activity': 'Activité du jour',
    'week_activity': 'Cette semaine',
    'overview': 'Aperçu',
    'services': 'Services',
    'clients': 'Clients',
    'commissions': 'Commissions',
    'reports': 'Rapports',

    // FX
    'live_rates': 'Taux live',
    'fx_rates': 'Taux de change',

    // Crypto
    'crypto_wallets': 'Portefeuilles Crypto',
    'live_prices': 'Cours en temps réel via CoinGecko',
    'last_update': 'Dernière MAJ',
    'send_crypto': 'Envoyer',
    'receive_crypto': 'Recevoir',
    'copy_address': 'Copier l\'adresse',
    'address_copied': 'Copiée !',
    'recipient_address': 'Adresse du destinataire',
    'crypto_warning': 'Les transactions crypto sont irréversibles. Vérifiez toujours l\'adresse.',
    'send_warning': 'Transaction réelle sur la blockchain. Vérifiez l\'adresse attentivement.',
    'only_send': 'Envoyez uniquement du',
    'to_this_address': 'à cette adresse. Tout autre actif sera perdu.',

    // Vault
    'vault_categories': 'Catégories de coffre',
    'savings_travel': 'Épargne Voyage',
    'savings_education': 'Épargne Éducation',
    'savings_emergency': 'Urgences',
    'savings_business': 'Business',
    'savings_general': 'Générale',
    'savings_custom': 'Objectif personnalisé',
    'maturity_date': 'Date de maturité',
    'lock_savings': 'Verrouiller l\'épargne',

    // Rewards / SEN
    'sen_balance': 'Solde SEN',
    'convert_sen': 'Convertir mes SEN',
    'earn_sen': 'Gagnez 1 SEN / 100 FCFA dépensés',
    'referral': 'Parrainage',
    'invite_friend': 'Invitez un ami, gagnez 1 000 FCFA',
    'referral_link': 'Lien de parrainage',
    'promo_code': 'Code promo',

    // Transport
    'buy_ticket': 'Acheter un billet',
    'departure': 'Départ',
    'arrival': 'Arrivée',
    'trip_info': 'Informations de voyage',

    // Bourse
    'bourse_full': 'Bourse Régionale des Valeurs Mobilières',
    'stock_info': 'Fiche action',
    'gains_losses': 'Gains / Pertes',

    // Auth
    'login': 'Se connecter',
    'signup': 'S\'inscrire',
    'client_account': 'Compte Client',
    'business_account': 'Compte Business',
    'agent_account': 'Agent WinD',

    // Scan
    'scan_to_collect': 'Scanner pour encaisser',
    'scan_to_send': 'Scanner pour envoyer',
    'scan_qr': 'Scanner QR',
    'validate_amount': 'Valider le montant',
    'enter_amount': 'Entrez le montant',

    // News ticker
    'news_ticker': 'Bande annonce',

    // Greeting
    'good_morning': 'Bonjour',
    'good_evening': 'Bonsoir',
  },
  en: {
    // Profile/Settings
    'profile': 'Profile',
    'personal_info': 'Personal Information',
    'security': 'Security',
    'connected_devices': 'Connected Devices',
    'notifications': 'Notifications',
    'language': 'Language',
    'help_support': 'Help & Support',
    'logout': 'Logout',
    'dark_mode': 'Dark Mode',
    'enabled': 'Enabled',
    'disabled': 'Disabled',

    // Dashboards
    'agent_dashboard': 'Agent Dashboard',
    'supermarket_dashboard': 'Supermarket Dashboard',
    'restaurant_dashboard': 'Restaurant Dashboard',
    'payroll': 'Payroll',
    
    // Personal Info
    'full_name': 'Full Name',
    'phone_number': 'Phone Number',
    'email_address': 'Email Address',
    'kyc_status': 'Verification Status',
    'verified': 'Verified',
    'not_verified': 'Not Verified',
    'address': 'Address',
    
    // Security
    'change_pin': 'Change PIN Code',
    'change_pin_desc': 'Modify your access code',
    'biometrics': 'Biometrics',
    'biometrics_desc': 'Fingerprint / Face ID',
    'two_factor': 'Two-Factor Authentication',
    'two_factor_desc': 'Enhanced security with SMS',
    'hide_balance': 'Hide Balance',
    'hide_balance_desc': 'On app launch',
    'auto_lock': 'Auto Lock',
    'auto_lock_desc': 'After 5 minutes of inactivity',
    
    // Devices
    'current_device': 'Current',
    'last_seen': 'Last Seen',
    'remove': 'Remove',
    'block': 'Block',
    'active_now': 'Active now',
    
    // Notifications
    'push_notifications': 'Push Notifications',
    'sms_notifications': 'SMS Notifications',
    'email_notifications': 'Email Notifications',
    'transaction_alerts': 'Transaction Alerts',
    'promo_offers': 'Promotional Offers',
    'security_alerts': 'Security Alerts',
    
    // Help & Support
    'ai_assistant': 'AI Assistant',
    'faq': 'Frequently Asked Questions',
    'contact_support': 'Contact Support',
    
    // Legal
    'terms_conditions': 'Terms & Conditions',
    'privacy_policy': 'Privacy Policy',
    'delete_account': 'Delete Account',
    'version': 'WinD v1.0.0',
    
    // Common
    'back': 'Back',
    'save': 'Save',
    'cancel': 'Cancel',
    'continue': 'Continue',
    'confirm': 'Confirm',
    'close': 'Close',
    'search': 'Search',
    'loading': 'Loading...',
    'error': 'Error',
    'success': 'Success',
    'retry': 'Retry',
    'no_data': 'No data',
    'see_all': 'See all',
    'amount': 'Amount',
    'date': 'Date',
    'status': 'Status',
    'details': 'Details',
    'share': 'Share',
    'copy': 'Copy',
    'download': 'Download',

    // Navigation
    'home': 'Home',
    'bourse': 'Stock Market',

    // Services
    'payments': 'Payments',
    'airtime': 'Airtime',
    'bank': 'Bank',
    'rewards': 'Rewards',
    'vault': 'Vault',
    'transport': 'Transport',
    'crypto': 'Crypto',
    'exchange': 'Exchange',
    'history': 'History',

    // Actions
    'send': 'Send',
    'receive': 'Receive',
    'collect': 'Collect',
    'scan': 'Scan',
    'pay': 'Pay',
    'deposit': 'Deposit',
    'withdraw': 'Withdraw',
    'convert': 'Convert',
    'export': 'Export',
    'export_pdf': 'Export PDF',

    // Balance
    'available_balance': 'Available Balance',
    'total_balance': 'Total Balance',
    'hide_show_balance': 'Hide / Show Balance',

    // Transactions
    'recent_transactions': 'Recent Transactions',
    'no_transactions': 'No transactions',
    'all': 'All',
    'sent': 'Sent',
    'received': 'Received',
    'bills': 'Bills',
    'week': 'Week',
    'month': 'Month',
    'year': 'Year',
    'statistics': 'Statistics',
    'total_volume': 'Total Volume',
    'avg_transaction': 'Avg. Transaction',

    // Agent
    'clients_served': 'Clients Served',
    'commission': 'Commission (2%)',
    'daily_commission': 'Daily Commission',
    'weekly_commission': 'Weekly Commission',
    'monthly_commission': 'Monthly Commission',
    'total_commission': 'Total Commission',
    'top_clients': 'Top Clients',
    'search_clients': 'Search client...',
    'generate_report': 'Generate Report',
    'today_activity': 'Today\'s Activity',
    'week_activity': 'This Week',
    'overview': 'Overview',
    'services': 'Services',
    'clients': 'Clients',
    'commissions': 'Commissions',
    'reports': 'Reports',

    // FX
    'live_rates': 'Live Rates',
    'fx_rates': 'Exchange Rates',

    // Crypto
    'crypto_wallets': 'Crypto Wallets',
    'live_prices': 'Live prices via CoinGecko',
    'last_update': 'Last update',
    'send_crypto': 'Send',
    'receive_crypto': 'Receive',
    'copy_address': 'Copy address',
    'address_copied': 'Copied!',
    'recipient_address': 'Recipient address',
    'crypto_warning': 'Crypto transactions are irreversible. Always verify the address.',
    'send_warning': 'Real blockchain transaction. Check the address carefully.',
    'only_send': 'Only send',
    'to_this_address': 'to this address. Any other asset will be lost.',

    // Vault
    'vault_categories': 'Vault Categories',
    'savings_travel': 'Travel Savings',
    'savings_education': 'Education Savings',
    'savings_emergency': 'Emergency',
    'savings_business': 'Business',
    'savings_general': 'General',
    'savings_custom': 'Custom Goal',
    'maturity_date': 'Maturity Date',
    'lock_savings': 'Lock Savings',

    // Rewards / SEN
    'sen_balance': 'SEN Balance',
    'convert_sen': 'Convert my SEN',
    'earn_sen': 'Earn 1 SEN / 100 FCFA spent',
    'referral': 'Referral',
    'invite_friend': 'Invite a friend, earn 1,000 FCFA',
    'referral_link': 'Referral Link',
    'promo_code': 'Promo Code',

    // Transport
    'buy_ticket': 'Buy Ticket',
    'departure': 'Departure',
    'arrival': 'Arrival',
    'trip_info': 'Trip Information',

    // Bourse
    'bourse_full': 'Regional Stock Exchange (BRVM)',
    'stock_info': 'Stock Sheet',
    'gains_losses': 'Gains / Losses',

    // Auth
    'login': 'Log In',
    'signup': 'Sign Up',
    'client_account': 'Client Account',
    'business_account': 'Business Account',
    'agent_account': 'WinD Agent',

    // Scan
    'scan_to_collect': 'Scan to collect',
    'scan_to_send': 'Scan to send',
    'scan_qr': 'Scan QR',
    'validate_amount': 'Validate amount',
    'enter_amount': 'Enter amount',

    // News ticker
    'news_ticker': 'News ticker',

    // Greeting
    'good_morning': 'Good morning',
    'good_evening': 'Good evening',
  }
};

const detectLanguage = (): Language => {
  const stored = localStorage.getItem('wind-language');
  if (stored) {
    try { const parsed = JSON.parse(stored); if (parsed?.state?.language) return parsed.state.language; } catch {}
  }
  const browserLang = navigator.language || (navigator as any).userLanguage || 'fr';
  return browserLang.startsWith('fr') ? 'fr' : 'en';
};

export const useLanguageStore = create<LanguageStore>()(
  persist(
    (set, get) => ({
      language: detectLanguage(),
      setLanguage: (language: Language) => set({ language }),
      t: (key: string) => {
        const { language } = get();
        return translations[language][key] || key;
      },
    }),
    {
      name: 'wind-language',
    }
  )
);
