import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import PageTransition from "@/components/PageTransition";
import { AuthProvider, useAuth } from "@/hooks/useAuth";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import SendPage from "./pages/SendPage";
import PaymentsPage from "./pages/PaymentsPage";
import AirtimePage from "./pages/AirtimePage";
import BankPage from "./pages/BankPage";
import RewardsPage from "./pages/RewardsPage";
import VaultPage from "./pages/VaultPage";
import TransportPage from "./pages/TransportPage";
import DepositPage from "./pages/DepositPage";
import AuthPage from "./pages/AuthPage";
import PinPage from "./pages/PinPage";
import ProfilePage from "./pages/ProfilePage";
import ScannerPage from "./pages/ScannerPage";
import SearchPage from "./pages/SearchPage";
import NotificationsPage from "./pages/NotificationsPage";
import HistoryPage from "./pages/HistoryPage";
import CryptoPage from "./pages/CryptoPage";
import BoursePage from "./pages/BoursePage";
import TermsPage from "./pages/TermsPage";
import PrivacyPage from "./pages/PrivacyPage";
import DeleteAccountPage from "./pages/DeleteAccountPage";
import AgentDashboard from "./pages/AgentDashboard";
import BusinessDashboard from "./pages/BusinessDashboard";
import PayrollPage from "./pages/PayrollPage";
import AccountingPage from "./pages/AccountingPage";
import AIChatPage from "./pages/AIChatPage";
import InvoicePage from "./pages/InvoicePage";
import ReferralPage from "./pages/ReferralPage";
import TicketHistoryPage from "./pages/TicketHistoryPage";
import NotificationSettingsPage from "./pages/NotificationSettingsPage";
import ExchangePage from "./pages/ExchangePage";
import AdminDashboardPage from "./pages/AdminDashboard";
import AdminSetupPage from "./pages/AdminSetupPage";
import AdminLoginPage from "./pages/AdminLoginPage";
import OnboardingPage from "./pages/OnboardingPage";

const queryClient = new QueryClient();

const ProtectedRoute = ({ children, allowedTypes }: { children: React.ReactNode; allowedTypes?: string[] }) => {
  const { user, loading, accountType } = useAuth();
  if (loading) return <div className="min-h-screen bg-background flex items-center justify-center"><div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin" /></div>;
  if (!user) return <Navigate to="/auth" replace />;
  return <>{children}</>;
};

const OnboardingGuard = ({ children }: { children: React.ReactNode }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen bg-background flex items-center justify-center"><div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin" /></div>;
  if (user) return <Navigate to="/" replace />;
  const done = localStorage.getItem("wind_onboarding_done");
  if (!done) return <Navigate to="/onboarding" replace />;
  return <>{children}</>;
};

const HomeRedirect = () => {
  const { accountType, loading } = useAuth();
  if (loading) return <div className="min-h-screen bg-background flex items-center justify-center"><div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin" /></div>;
  if (accountType === "agent") return <Navigate to="/agent-dashboard" replace />;
  if (accountType === "enterprise") return <Navigate to="/business-dashboard" replace />;
  return <Index />;
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <PageTransition>
            <Routes>
              <Route path="/onboarding" element={<OnboardingPage />} />
              <Route path="/auth" element={<OnboardingGuard><AuthPage /></OnboardingGuard>} />
              <Route path="/" element={<ProtectedRoute><HomeRedirect /></ProtectedRoute>} />
              <Route path="/pin" element={<ProtectedRoute><PinPage /></ProtectedRoute>} />
              <Route path="/send" element={<ProtectedRoute><SendPage /></ProtectedRoute>} />
              <Route path="/payments" element={<ProtectedRoute><PaymentsPage /></ProtectedRoute>} />
              <Route path="/airtime" element={<ProtectedRoute><AirtimePage /></ProtectedRoute>} />
              <Route path="/bank" element={<ProtectedRoute><BankPage /></ProtectedRoute>} />
              <Route path="/rewards" element={<ProtectedRoute><RewardsPage /></ProtectedRoute>} />
              <Route path="/vault" element={<ProtectedRoute><VaultPage /></ProtectedRoute>} />
              <Route path="/transport" element={<ProtectedRoute><TransportPage /></ProtectedRoute>} />
              <Route path="/deposit" element={<ProtectedRoute><DepositPage /></ProtectedRoute>} />
              <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
              <Route path="/scanner" element={<ProtectedRoute><ScannerPage /></ProtectedRoute>} />
              <Route path="/search" element={<ProtectedRoute><SearchPage /></ProtectedRoute>} />
              <Route path="/notifications" element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />
              <Route path="/notification-settings" element={<ProtectedRoute><NotificationSettingsPage /></ProtectedRoute>} />
              <Route path="/history" element={<ProtectedRoute><HistoryPage /></ProtectedRoute>} />
              <Route path="/crypto" element={<ProtectedRoute><CryptoPage /></ProtectedRoute>} />
              <Route path="/bourse" element={<ProtectedRoute><BoursePage /></ProtectedRoute>} />
              <Route path="/agent-dashboard" element={<ProtectedRoute><AgentDashboard /></ProtectedRoute>} />
              <Route path="/business-dashboard" element={<ProtectedRoute><BusinessDashboard /></ProtectedRoute>} />
              <Route path="/supermarket-dashboard" element={<Navigate to="/business-dashboard" replace />} />
              <Route path="/restaurant-dashboard" element={<Navigate to="/business-dashboard" replace />} />
              <Route path="/payroll" element={<ProtectedRoute><PayrollPage /></ProtectedRoute>} />
              <Route path="/accounting" element={<ProtectedRoute><AccountingPage /></ProtectedRoute>} />
              <Route path="/ai-chat" element={<ProtectedRoute><AIChatPage /></ProtectedRoute>} />
              <Route path="/invoice" element={<ProtectedRoute><InvoicePage /></ProtectedRoute>} />
              <Route path="/referral" element={<ProtectedRoute><ReferralPage /></ProtectedRoute>} />
              <Route path="/tickets" element={<ProtectedRoute><TicketHistoryPage /></ProtectedRoute>} />
              <Route path="/exchange" element={<ProtectedRoute><ExchangePage /></ProtectedRoute>} />
              <Route path="/admin" element={<ProtectedRoute><AdminDashboardPage /></ProtectedRoute>} />
              <Route path="/admin-setup" element={<ProtectedRoute><AdminSetupPage /></ProtectedRoute>} />
              <Route path="/admin-login" element={<AdminLoginPage />} />
              <Route path="/terms" element={<TermsPage />} />
              <Route path="/privacy" element={<PrivacyPage />} />
              <Route path="/delete-account" element={<ProtectedRoute><DeleteAccountPage /></ProtectedRoute>} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </PageTransition>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
