import { useMemo } from "react";
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, AreaChart, Area, CartesianGrid
} from "recharts";
import { useLanguageStore } from "@/stores/languageStore";

interface Transaction {
  amount: number;
  created_at: string;
  category: string;
  type: string;
}

const COLORS = ["hsl(211,80%,50%)", "hsl(43,85%,55%)", "hsl(152,60%,45%)", "hsl(0,72%,55%)", "hsl(280,60%,50%)", "hsl(30,80%,55%)"];

const AccountStats = ({ transactions }: { transactions: Transaction[] }) => {
  const { language } = useLanguageStore();
  const t = language === "fr"
    ? { revenue: "Revenus", expenses: "Dépenses", byCategory: "Par catégorie", weekly: "Activité hebdomadaire", avg: "Moy./jour actif", trend: "Tendance 6 mois" }
    : { revenue: "Revenue", expenses: "Expenses", byCategory: "By category", weekly: "Weekly activity", avg: "Avg/active day", trend: "6-month trend" };

  const now = new Date();
  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);

  const trendData = useMemo(() => {
    const months: { name: string; revenue: number; expenses: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const label = d.toLocaleDateString(language === "fr" ? "fr-FR" : "en-US", { month: "short" });
      const monthTxs = transactions.filter(tx => tx.created_at.startsWith(key));
      months.push({
        name: label,
        revenue: monthTxs.filter(tx => tx.type === "received").reduce((s, tx) => s + tx.amount, 0),
        expenses: monthTxs.filter(tx => tx.type !== "received").reduce((s, tx) => s + tx.amount, 0),
      });
    }
    return months;
  }, [transactions, language]);

  const categoryData = useMemo(() => {
    const map: Record<string, number> = {};
    transactions.forEach(tx => {
      map[tx.category] = (map[tx.category] || 0) + tx.amount;
    });
    return Object.entries(map).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 6);
  }, [transactions]);

  const weeklyData = useMemo(() => {
    const days = language === "fr" ? ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"] : ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    const counts = new Array(7).fill(0);
    const weekAgo = new Date(now.getTime() - 7 * 86400000);
    transactions.filter(tx => new Date(tx.created_at) >= weekAgo).forEach(tx => {
      const day = (new Date(tx.created_at).getDay() + 6) % 7;
      counts[day]++;
    });
    return days.map((name, i) => ({ name, count: counts[i] }));
  }, [transactions, language]);

  const totalRevenue = transactions.filter(tx => tx.type === "received").reduce((s, tx) => s + tx.amount, 0);
  const totalExpenses = transactions.filter(tx => tx.type !== "received").reduce((s, tx) => s + tx.amount, 0);

  return (
    <div className="space-y-4">
      {/* Revenue vs Expenses */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-success/10 border border-success/20 p-3">
          <p className="text-[10px] text-muted-foreground">{t.revenue}</p>
          <p className="text-sm font-bold text-success">{totalRevenue.toLocaleString()} F</p>
        </div>
        <div className="rounded-xl bg-destructive/10 border border-destructive/20 p-3">
          <p className="text-[10px] text-muted-foreground">{t.expenses}</p>
          <p className="text-sm font-bold text-destructive">{totalExpenses.toLocaleString()} F</p>
        </div>
      </div>

      {/* 6-month trend */}
      <div className="rounded-xl bg-card border border-border p-4">
        <p className="text-xs font-semibold text-foreground mb-3">{t.trend}</p>
        <ResponsiveContainer width="100%" height={160}>
          <AreaChart data={trendData}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis dataKey="name" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
            <YAxis tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
            <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8 }} />
            <Area type="monotone" dataKey="revenue" stroke="hsl(152,60%,45%)" fill="hsl(152,60%,45%)" fillOpacity={0.2} name={t.revenue} />
            <Area type="monotone" dataKey="expenses" stroke="hsl(0,72%,55%)" fill="hsl(0,72%,55%)" fillOpacity={0.2} name={t.expenses} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Category pie */}
      {categoryData.length > 0 && (
        <div className="rounded-xl bg-card border border-border p-4">
          <p className="text-xs font-semibold text-foreground mb-3">{t.byCategory}</p>
          <ResponsiveContainer width="100%" height={140}>
            <PieChart>
              <Pie data={categoryData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={55} innerRadius={30}>
                {categoryData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8 }} />
            </PieChart>
          </ResponsiveContainer>
          <div className="flex flex-wrap gap-2 mt-2">
            {categoryData.map((c, i) => (
              <span key={c.name} className="text-[10px] text-muted-foreground flex items-center gap-1">
                <span className="w-2 h-2 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
                {c.name}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Weekly bar */}
      <div className="rounded-xl bg-card border border-border p-4">
        <p className="text-xs font-semibold text-foreground mb-3">{t.weekly}</p>
        <ResponsiveContainer width="100%" height={120}>
          <BarChart data={weeklyData}>
            <XAxis dataKey="name" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
            <YAxis tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" allowDecimals={false} />
            <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8 }} />
            <Bar dataKey="count" fill="hsl(211,80%,50%)" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default AccountStats;
