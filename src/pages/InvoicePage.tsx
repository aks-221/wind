import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { FileText, Download, Calendar, Building2 } from "lucide-react";
import { jsPDF } from "jspdf";
import ServicePageLayout from "@/components/ServicePageLayout";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useLanguageStore } from "@/stores/languageStore";
import { toast } from "sonner";

type Transaction = {
  id: string;
  amount: number;
  type: string;
  category: string;
  description: string | null;
  recipient: string | null;
  created_at: string;
};

type Profile = {
  full_name: string | null;
  business_name: string | null;
  phone: string | null;
  address: string | null;
  ninea_number: string | null;
};

const InvoicePage = () => {
  const { user } = useAuth();
  const { language } = useLanguageStore();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [period, setPeriod] = useState<"week" | "month" | "year">("month");
  const [loading, setLoading] = useState(true);

  const text = language === "fr" ? {
    title: "Factures",
    generate: "Générer la facture",
    period: "Période",
    week: "Semaine",
    month: "Mois",
    year: "Année",
    transactions: "Transactions",
    total: "Total",
    noTransactions: "Aucune transaction pour cette période",
    invoice: "FACTURE",
    date: "Date",
    reference: "Référence",
    from: "Émetteur",
    description: "Description",
    amount: "Montant",
    generating: "Génération en cours...",
    success: "Facture générée avec succès!",
  } : {
    title: "Invoices",
    generate: "Generate invoice",
    period: "Period",
    week: "Week",
    month: "Month",
    year: "Year",
    transactions: "Transactions",
    total: "Total",
    noTransactions: "No transactions for this period",
    invoice: "INVOICE",
    date: "Date",
    reference: "Reference",
    from: "From",
    description: "Description",
    amount: "Amount",
    generating: "Generating...",
    success: "Invoice generated successfully!",
  };

  useEffect(() => {
    if (!user) return;

    const fetchData = async () => {
      setLoading(true);
      
      // Calculate date range
      const now = new Date();
      let startDate = new Date();
      if (period === "week") {
        startDate.setDate(now.getDate() - 7);
      } else if (period === "month") {
        startDate.setMonth(now.getMonth() - 1);
      } else {
        startDate.setFullYear(now.getFullYear() - 1);
      }

      const [txRes, profileRes] = await Promise.all([
        supabase
          .from("transactions")
          .select("*")
          .eq("user_id", user.id)
          .gte("created_at", startDate.toISOString())
          .order("created_at", { ascending: false }),
        supabase
          .from("profiles")
          .select("full_name, business_name, phone, address, ninea_number")
          .eq("id", user.id)
          .single(),
      ]);

      if (txRes.data) setTransactions(txRes.data);
      if (profileRes.data) setProfile(profileRes.data);
      setLoading(false);
    };

    fetchData();
  }, [user, period]);

  const total = transactions.reduce((sum, t) => {
    return t.type === "received" ? sum + Number(t.amount) : sum - Number(t.amount);
  }, 0);

  const generatePDF = () => {
    toast.loading(text.generating);
    
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    
    // Header
    doc.setFillColor(59, 130, 246);
    doc.rect(0, 0, pageWidth, 40, "F");
    
    // Logo text
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(24);
    doc.setFont("helvetica", "bold");
    doc.text("WinD", 20, 25);
    
    // Invoice title
    doc.setFontSize(12);
    doc.text(text.invoice, pageWidth - 20, 20, { align: "right" });
    doc.setFontSize(10);
    doc.text(`#INV-${Date.now().toString(36).toUpperCase()}`, pageWidth - 20, 28, { align: "right" });
    
    // Reset text color
    doc.setTextColor(0, 0, 0);
    
    // Company info
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    let yPos = 55;
    
    doc.setFont("helvetica", "bold");
    doc.text(text.from + ":", 20, yPos);
    doc.setFont("helvetica", "normal");
    yPos += 7;
    doc.text(profile?.business_name || profile?.full_name || "WinD User", 20, yPos);
    if (profile?.phone) {
      yPos += 5;
      doc.text(profile.phone, 20, yPos);
    }
    if (profile?.address) {
      yPos += 5;
      doc.text(profile.address, 20, yPos);
    }
    if (profile?.ninea_number) {
      yPos += 5;
      doc.text(`NINEA: ${profile.ninea_number}`, 20, yPos);
    }
    
    // Date
    doc.setFont("helvetica", "bold");
    doc.text(text.date + ":", pageWidth - 60, 55);
    doc.setFont("helvetica", "normal");
    doc.text(new Date().toLocaleDateString(language === "fr" ? "fr-FR" : "en-US"), pageWidth - 60, 62);
    
    // Table header
    yPos = 95;
    doc.setFillColor(240, 240, 240);
    doc.rect(20, yPos - 5, pageWidth - 40, 10, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.text(text.date, 22, yPos);
    doc.text(text.description, 55, yPos);
    doc.text(text.amount, pageWidth - 22, yPos, { align: "right" });
    
    // Table rows
    doc.setFont("helvetica", "normal");
    yPos += 12;
    
    transactions.slice(0, 20).forEach((tx) => {
      const date = new Date(tx.created_at).toLocaleDateString(language === "fr" ? "fr-FR" : "en-US");
      const desc = tx.description || tx.category;
      const amount = tx.type === "received" 
        ? `+${Number(tx.amount).toLocaleString("fr-FR")} F` 
        : `-${Number(tx.amount).toLocaleString("fr-FR")} F`;
      
      doc.setTextColor(tx.type === "received" ? 34 : 0, tx.type === "received" ? 139 : 0, tx.type === "received" ? 34 : 0);
      
      doc.text(date, 22, yPos);
      doc.setTextColor(0, 0, 0);
      doc.text(desc.substring(0, 40), 55, yPos);
      doc.setTextColor(tx.type === "received" ? 34 : 220, tx.type === "received" ? 139 : 38, tx.type === "received" ? 34 : 38);
      doc.text(amount, pageWidth - 22, yPos, { align: "right" });
      
      yPos += 8;
      
      if (yPos > 260) {
        doc.addPage();
        yPos = 30;
      }
    });
    
    // Total
    doc.setTextColor(0, 0, 0);
    yPos += 10;
    doc.setDrawColor(200, 200, 200);
    doc.line(20, yPos - 5, pageWidth - 20, yPos - 5);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text(text.total + ":", 120, yPos);
    doc.setTextColor(total >= 0 ? 34 : 220, total >= 0 ? 139 : 38, total >= 0 ? 34 : 38);
    doc.text(`${total >= 0 ? "+" : ""}${total.toLocaleString("fr-FR")} FCFA`, pageWidth - 22, yPos, { align: "right" });
    
    // Footer
    doc.setTextColor(150, 150, 150);
    doc.setFontSize(8);
    doc.setFont("helvetica", "normal");
    doc.text("WinD - Tous les transferts : Une seule Appli", pageWidth / 2, 285, { align: "center" });
    doc.text("www.windfinance.com | support@windfinance.com", pageWidth / 2, 290, { align: "center" });
    
    // Save
    doc.save(`facture-wind-${new Date().toISOString().split("T")[0]}.pdf`);
    toast.dismiss();
    toast.success(text.success);
  };

  return (
    <ServicePageLayout title={text.title} icon={FileText} iconColor="bg-primary/20 text-primary">
      <div className="space-y-6">
        {/* Period selector */}
        <div className="flex bg-muted rounded-xl p-1">
          {(["week", "month", "year"] as const).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`flex-1 py-2 rounded-lg text-xs font-medium transition-all ${
                period === p ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
              }`}
            >
              {text[p]}
            </button>
          ))}
        </div>

        {/* Summary */}
        <div className="p-4 rounded-xl bg-card border border-border">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Calendar size={16} className="text-muted-foreground" />
              <span className="text-sm text-muted-foreground">{text.period}</span>
            </div>
            <span className="text-sm font-medium text-foreground">{text[period]}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">{text.transactions}</span>
            <span className="text-sm font-medium text-foreground">{transactions.length}</span>
          </div>
          <div className="flex items-center justify-between mt-2">
            <span className="text-sm text-muted-foreground">{text.total}</span>
            <span className={`text-lg font-bold ${total >= 0 ? "text-green-500" : "text-destructive"}`}>
              {total >= 0 ? "+" : ""}{total.toLocaleString("fr-FR")} F
            </span>
          </div>
        </div>

        {/* Transaction list */}
        <div className="space-y-2">
          <h3 className="font-heading font-semibold text-foreground">{text.transactions}</h3>
          {loading ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-16 rounded-xl bg-muted animate-pulse" />
              ))}
            </div>
          ) : transactions.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">{text.noTransactions}</p>
          ) : (
            transactions.slice(0, 10).map((tx, i) => (
              <motion.div
                key={tx.id}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="flex items-center justify-between p-3 rounded-xl bg-card border border-border"
              >
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                    tx.type === "received" ? "bg-green-500/10 text-green-500" : "bg-destructive/10 text-destructive"
                  }`}>
                    <FileText size={14} />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-foreground">{tx.description || tx.category}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(tx.created_at).toLocaleDateString(language === "fr" ? "fr-FR" : "en-US")}
                    </p>
                  </div>
                </div>
                <span className={`text-sm font-bold ${tx.type === "received" ? "text-green-500" : "text-destructive"}`}>
                  {tx.type === "received" ? "+" : "-"}{Number(tx.amount).toLocaleString("fr-FR")} F
                </span>
              </motion.div>
            ))
          )}
        </div>

        {/* Generate button */}
        <button
          onClick={generatePDF}
          disabled={transactions.length === 0}
          className="w-full py-4 rounded-xl gradient-primary text-primary-foreground font-semibold disabled:opacity-40 flex items-center justify-center gap-2"
        >
          <Download size={18} />
          {text.generate}
        </button>
      </div>
    </ServicePageLayout>
  );
};

export default InvoicePage;
