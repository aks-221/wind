import { useEffect, useState } from "react";
import { UtensilsCrossed, CalendarDays, Wallet, ClipboardList } from "lucide-react";
import ServicePageLayout from "@/components/ServicePageLayout";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";

const RestaurantDashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({ today: 0, week: 0, orders: 0 });

  useEffect(() => {
    if (!user) return;

    const load = async () => {
      const now = new Date();
      const weekAgo = new Date(now);
      weekAgo.setDate(now.getDate() - 7);

      const { data: tx } = await supabase.from("transactions").select("amount,created_at").eq("user_id", user.id);

      const todayKey = now.toISOString().split("T")[0];
      const today = (tx ?? []).filter((t) => t.created_at.startsWith(todayKey)).reduce((sum, t) => sum + Number(t.amount), 0);
      const week = (tx ?? [])
        .filter((t) => new Date(t.created_at) >= weekAgo)
        .reduce((sum, t) => sum + Number(t.amount), 0);

      setStats({ today, week, orders: (tx ?? []).length });
    };

    load();
  }, [user]);

  return (
    <ServicePageLayout title="Dashboard Restaurant" icon={UtensilsCrossed} iconColor="bg-primary/10 text-primary">
      <div className="space-y-3">
        <div className="rounded-xl gradient-primary p-4 text-primary-foreground">
          <p className="text-xs opacity-90">Revenus du jour</p>
          <p className="text-2xl font-heading font-bold">{stats.today.toLocaleString("fr-FR")} FCFA</p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-card border border-border p-4">
            <p className="text-xs text-muted-foreground">7 derniers jours</p>
            <p className="text-sm font-bold text-foreground">{stats.week.toLocaleString("fr-FR")} FCFA</p>
          </div>
          <div className="rounded-xl bg-card border border-border p-4">
            <p className="text-xs text-muted-foreground">Commandes</p>
            <p className="text-sm font-bold text-foreground">{stats.orders}</p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <button className="rounded-xl bg-muted p-3 text-xs text-foreground flex flex-col items-center gap-1"><ClipboardList size={15} /> Menus</button>
          <button className="rounded-xl bg-muted p-3 text-xs text-foreground flex flex-col items-center gap-1"><CalendarDays size={15} /> Réserv.</button>
          <button className="rounded-xl bg-muted p-3 text-xs text-foreground flex flex-col items-center gap-1"><Wallet size={15} /> Caisse</button>
        </div>
      </div>
    </ServicePageLayout>
  );
};

export default RestaurantDashboard;
