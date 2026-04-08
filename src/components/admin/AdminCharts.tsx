import { useMemo } from "react";
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { useLanguageStore } from "@/stores/languageStore";

interface AdminChartsProps {
  transactions: any[];
  profiles: any[];
}

const AdminCharts = ({ transactions, profiles }: AdminChartsProps) => {
  const { language } = useLanguageStore();

  const txByDay = useMemo(() => {
    const map: Record<string, { date: string; count: number; volume: number }> = {};
    const now = new Date();
    for (let i = 29; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      map[key] = { date: d.toLocaleDateString(language === "fr" ? "fr-FR" : "en-US", { day: "2-digit", month: "short" }), count: 0, volume: 0 };
    }
    transactions.forEach(tx => {
      const key = tx.created_at?.slice(0, 10);
      if (map[key]) {
        map[key].count++;
        map[key].volume += Number(tx.amount) || 0;
      }
    });
    return Object.values(map);
  }, [transactions, language]);

  const signupsByDay = useMemo(() => {
    const map: Record<string, { date: string; count: number }> = {};
    const now = new Date();
    for (let i = 29; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      map[key] = { date: d.toLocaleDateString(language === "fr" ? "fr-FR" : "en-US", { day: "2-digit", month: "short" }), count: 0 };
    }
    profiles.forEach(p => {
      const key = p.created_at?.slice(0, 10);
      if (map[key]) map[key].count++;
    });
    return Object.values(map);
  }, [profiles, language]);

  return (
    <div className="space-y-4">
      {/* Transactions per day */}
      <div className="p-4 rounded-xl bg-card border border-border">
        <h3 className="text-sm font-heading font-semibold text-foreground mb-3">
          {language === "fr" ? "Transactions / jour (30j)" : "Transactions / day (30d)"}
        </h3>
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={txByDay}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis dataKey="date" tick={{ fontSize: 8, fill: "hsl(var(--muted-foreground))" }} interval={4} />
            <YAxis tick={{ fontSize: 9, fill: "hsl(var(--muted-foreground))" }} allowDecimals={false} />
            <Tooltip
              contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "0.75rem", fontSize: "12px" }}
              labelStyle={{ color: "hsl(var(--foreground))" }}
            />
            <Bar dataKey="count" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} name={language === "fr" ? "Transactions" : "Transactions"} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Signups per day */}
      <div className="p-4 rounded-xl bg-card border border-border">
        <h3 className="text-sm font-heading font-semibold text-foreground mb-3">
          {language === "fr" ? "Inscriptions / jour (30j)" : "Signups / day (30d)"}
        </h3>
        <ResponsiveContainer width="100%" height={180}>
          <LineChart data={signupsByDay}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis dataKey="date" tick={{ fontSize: 8, fill: "hsl(var(--muted-foreground))" }} interval={4} />
            <YAxis tick={{ fontSize: 9, fill: "hsl(var(--muted-foreground))" }} allowDecimals={false} />
            <Tooltip
              contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "0.75rem", fontSize: "12px" }}
              labelStyle={{ color: "hsl(var(--foreground))" }}
            />
            <Line type="monotone" dataKey="count" stroke="hsl(var(--success))" strokeWidth={2} dot={false} name={language === "fr" ? "Inscriptions" : "Signups"} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Volume per day */}
      <div className="p-4 rounded-xl bg-card border border-border">
        <h3 className="text-sm font-heading font-semibold text-foreground mb-3">
          {language === "fr" ? "Volume / jour (FCFA)" : "Volume / day (FCFA)"}
        </h3>
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={txByDay}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis dataKey="date" tick={{ fontSize: 8, fill: "hsl(var(--muted-foreground))" }} interval={4} />
            <YAxis tick={{ fontSize: 9, fill: "hsl(var(--muted-foreground))" }} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
            <Tooltip
              contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "0.75rem", fontSize: "12px" }}
              formatter={(value: number) => [`${value.toLocaleString()} F`, "Volume"]}
            />
            <Bar dataKey="volume" fill="hsl(var(--secondary))" radius={[4, 4, 0, 0]} name="Volume" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default AdminCharts;
