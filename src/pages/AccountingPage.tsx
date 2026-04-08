import { useEffect, useMemo, useState } from "react";
import { BarChart3 } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line } from "recharts";
import ServicePageLayout from "@/components/ServicePageLayout";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useLanguageStore } from "@/stores/languageStore";

type Transaction = { amount: number; type: string; created_at: string };

const AccountingPage = () => {
  const { user } = useAuth();
  const { language } = useLanguageStore();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [period, setPeriod] = useState<"day" | "week" | "month">("week");

  const text = useMemo(() => language === "fr" ? {
    title: "Comptabilité",
    day: "Jour",
    week: "Semaine",
    month: "Mois",
    revenue: "Revenus",
    expenses: "Dépenses",
    net: "Net",
  } : {
    title: "Accounting",
    day: "Day",
    week: "Week",
    month: "Month",
    revenue: "Revenue",
    expenses: "Expenses",
    net: "Net",
  }, [language]);

  useEffect(() => {
    if (!user) return;
    supabase.from("transactions").select("amount, type, created_at").eq("user_id", user.id).order("created_at", { ascending: true })
      .then(({ data }) => { if (data) setTransactions(data); });
  }, [user]);

  const chartData = useMemo(() => {
    const now = new Date();
    const groups: Record<string, { revenue: number; expenses: number }> = {};

    transactions.forEach(t => {
      const d = new Date(t.created_at);
      let key: string;
      if (period === "day") {
        key = `${d.getHours()}h`;
      } else if (period === "week") {
        const days = ["Dim", "Lun", "Mar", "Mer", "Jeu", "Ven", "Sam"];
        key = days[d.getDay()];
      } else {
        key = `${d.getDate()}/${d.getMonth() + 1}`;
      }

      if (!groups[key]) groups[key] = { revenue: 0, expenses: 0 };
      if (t.type === "received") {
        groups[key].revenue += Number(t.amount);
      } else {
        groups[key].expenses += Number(t.amount);
      }
    });

    return Object.entries(groups).map(([name, v]) => ({
      name,
      revenue: v.revenue,
      expenses: v.expenses,
      net: v.revenue - v.expenses,
    }));
  }, [transactions, period]);

  const totals = useMemo(() => {
    const rev = transactions.filter(t => t.type === "received").reduce((s, t) => s + Number(t.amount), 0);
    const exp = transactions.filter(t => t.type !== "received").reduce((s, t) => s + Number(t.amount), 0);
    return { revenue: rev, expenses: exp, net: rev - exp };
  }, [transactions]);

  return (
    <ServicePageLayout title={text.title} icon={BarChart3} iconColor="bg-primary/20 text-primary">
      <div className="space-y-6">
        {/* Summary cards */}
        <div className="grid grid-cols-3 gap-2">
          {[
            { label: text.revenue, value: totals.revenue, color: "text-green-500" },
            { label: text.expenses, value: totals.expenses, color: "text-destructive" },
            { label: text.net, value: totals.net, color: totals.net >= 0 ? "text-green-500" : "text-destructive" },
          ].map(c => (
            <div key={c.label} className="rounded-xl bg-card border border-border p-3 text-center">
              <p className="text-[10px] text-muted-foreground">{c.label}</p>
              <p className={`text-sm font-bold ${c.color}`}>{c.value.toLocaleString("fr-FR")}</p>
            </div>
          ))}
        </div>

        {/* Period toggle */}
        <div className="flex bg-muted rounded-xl p-1">
          {(["day", "week", "month"] as const).map(p => (
            <button key={p} onClick={() => setPeriod(p)} className={`flex-1 py-2 rounded-lg text-xs font-medium transition-all ${period === p ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"}`}>
              {text[p]}
            </button>
          ))}
        </div>

        {/* Bar Chart */}
        <div className="rounded-2xl bg-card border border-border p-4">
          <p className="text-sm font-semibold text-foreground mb-3">{text.revenue} / {text.expenses}</p>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={chartData}>
              <XAxis dataKey="name" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
              <YAxis tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
              <Tooltip />
              <Bar dataKey="revenue" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              <Bar dataKey="expenses" fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Line Chart */}
        <div className="rounded-2xl bg-card border border-border p-4">
          <p className="text-sm font-semibold text-foreground mb-3">{text.net}</p>
          <ResponsiveContainer width="100%" height={150}>
            <LineChart data={chartData}>
              <XAxis dataKey="name" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
              <YAxis tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
              <Tooltip />
              <Line type="monotone" dataKey="net" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </ServicePageLayout>
  );
};

export default AccountingPage;
