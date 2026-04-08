import { useEffect, useState } from "react";
import { Store, ShoppingCart, Wallet, Boxes, BarChart3 } from "lucide-react";
import ServicePageLayout from "@/components/ServicePageLayout";
import AccountStats from "@/components/AccountStats";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useLanguageStore } from "@/stores/languageStore";

const SupermarketDashboard = () => {
  const { user } = useAuth();
  const { language } = useLanguageStore();
  const [stats, setStats] = useState({ today: 0, total: 0, orders: 0 });
  const [transactions, setTransactions] = useState<any[]>([]);
  const [showStats, setShowStats] = useState(false);

  const t = language === "fr"
    ? { sales: "Ventes du jour", total: "Ventes totales", tickets: "Tickets", cash: "Caisse", stock: "Stock", collect: "Encaisser", stats: "Statistiques" }
    : { sales: "Today's sales", total: "Total sales", tickets: "Tickets", cash: "Register", stock: "Stock", collect: "Collect", stats: "Statistics" };

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const today = new Date().toISOString().split("T")[0];
      const { data: tx } = await supabase.from("transactions").select("*").eq("user_id", user.id);
      const all = tx ?? [];
      const total = all.reduce((sum, t) => sum + Number(t.amount), 0);
      const todayTotal = all.filter((t) => t.created_at.startsWith(today)).reduce((sum, t) => sum + Number(t.amount), 0);
      setStats({ total, today: todayTotal, orders: all.length });
      setTransactions(all);
    };
    load();
  }, [user]);

  return (
    <ServicePageLayout title={language === "fr" ? "Dashboard Entreprise" : "Business Dashboard"} icon={Store} iconColor="bg-secondary/20 text-gold-dark">
      <div className="space-y-3">
        <div className="rounded-xl bg-card border border-border p-4">
          <p className="text-xs text-muted-foreground">{t.sales}</p>
          <p className="text-2xl font-heading font-bold text-foreground">{stats.today.toLocaleString("fr-FR")} FCFA</p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-muted/50 border border-border p-4">
            <p className="text-xs text-muted-foreground">{t.total}</p>
            <p className="text-sm font-bold text-foreground">{stats.total.toLocaleString("fr-FR")} FCFA</p>
          </div>
          <div className="rounded-xl bg-muted/50 border border-border p-4">
            <p className="text-xs text-muted-foreground">{t.tickets}</p>
            <p className="text-sm font-bold text-foreground">{stats.orders}</p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 pt-1">
          <button className="rounded-xl bg-muted p-3 text-xs text-foreground flex flex-col items-center gap-1"><ShoppingCart size={15} /> {t.cash}</button>
          <button className="rounded-xl bg-muted p-3 text-xs text-foreground flex flex-col items-center gap-1"><Boxes size={15} /> {t.stock}</button>
          <button className="rounded-xl gradient-primary p-3 text-xs text-primary-foreground font-semibold flex flex-col items-center gap-1"><Wallet size={15} /> {t.collect}</button>
        </div>

        <button
          onClick={() => setShowStats(!showStats)}
          className="w-full py-3 rounded-xl bg-muted flex items-center justify-center gap-2 text-sm font-medium text-foreground"
        >
          <BarChart3 size={16} className={showStats ? "text-primary" : ""} />
          {t.stats}
        </button>

        {showStats && <AccountStats transactions={transactions} />}
      </div>
    </ServicePageLayout>
  );
};

export default SupermarketDashboard;
