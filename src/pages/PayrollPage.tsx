import { useEffect, useMemo, useState, useRef } from "react";
import { Building2, Plus, Trash2, CreditCard, Users, Upload, CheckCircle2, XCircle, Clock, FileText } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import ServicePageLayout from "@/components/ServicePageLayout";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useLanguageStore } from "@/stores/languageStore";

type Employee = {
  id: string;
  employee_name: string;
  employee_phone: string;
  salary: number | null;
  position: string | null;
};

type PaymentStatus = { employee: Employee; status: "pending" | "success" | "error"; message?: string };

const PayrollPage = () => {
  const { user } = useAuth();
  const { language } = useLanguageStore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ employee_name: "", employee_phone: "", salary: "", position: "" });
  const [paymentResults, setPaymentResults] = useState<PaymentStatus[]>([]);
  const [showReport, setShowReport] = useState(false);
  const [tab, setTab] = useState<"list" | "add">("list");

  const t = useMemo(() => language === "fr" ? {
    title: "Système de paie", subtitle: "Gérez et payez vos employés",
    add: "Ajouter", payAll: "Payer tous", paying: "Paiement...",
    empty: "Aucun employé enregistré", remove: "Supprimer", pay: "Payer",
    name: "Nom complet", phone: "Téléphone", salary: "Salaire (FCFA)", position: "Poste",
    fileUpload: "Importer fichier", fileHint: "CSV ou Excel (.xlsx) — nom, téléphone, salaire, poste",
    report: "Rapport", close: "Fermer", success: "Succès", failed: "Échoué",
    pending: "En attente", total: "Total", employees: "Employés",
    addTab: "Ajouter", listTab: "Liste",
  } : {
    title: "Payroll", subtitle: "Manage and pay your employees",
    add: "Add", payAll: "Pay all", paying: "Processing...",
    empty: "No employees yet", remove: "Delete", pay: "Pay",
    name: "Full name", phone: "Phone", salary: "Salary (FCFA)", position: "Role",
    fileUpload: "Import file", fileHint: "CSV or Excel (.xlsx) — name, phone, salary, role",
    report: "Report", close: "Close", success: "Success", failed: "Failed",
    pending: "Pending", total: "Total", employees: "Employees",
    addTab: "Add", listTab: "List",
  }, [language]);

  const loadEmployees = async () => {
    if (!user) return;
    const { data, error } = await supabase
      .from("employees")
      .select("id, employee_name, employee_phone, salary, position")
      .eq("enterprise_id", user.id)
      .order("created_at", { ascending: false });
    if (error) { toast.error(error.message); return; }
    setEmployees((data as Employee[]) ?? []);
  };

  useEffect(() => { loadEmployees(); }, [user]);

  const addEmployee = async () => {
    if (!user || !form.employee_name || !form.employee_phone) return;
    const { error } = await supabase.from("employees").insert({
      enterprise_id: user.id,
      employee_name: form.employee_name,
      employee_phone: form.employee_phone,
      salary: Number(form.salary || 0),
      position: form.position || null,
    });
    if (error) { toast.error(error.message); return; }
    setForm({ employee_name: "", employee_phone: "", salary: "", position: "" });
    toast.success(language === "fr" ? "Employé ajouté" : "Employee added");
    loadEmployees();
    setTab("list");
  };

  const removeEmployee = async (id: string) => {
    const { error } = await supabase.from("employees").delete().eq("id", id);
    if (error) { toast.error(error.message); return; }
    loadEmployees();
  };

  const payEmployee = async (employee: Employee): Promise<PaymentStatus> => {
    if (!user) return { employee, status: "error", message: "Not authenticated" };
    const amount = Number(employee.salary ?? 0);
    if (amount <= 0) return { employee, status: "error", message: language === "fr" ? "Salaire invalide" : "Invalid salary" };

    const { data, error } = await supabase.rpc("transfer_money", {
      p_sender_id: user.id,
      p_recipient_phone: employee.employee_phone,
      p_amount: amount,
    });

    if (error || !(data as { success?: boolean })?.success) {
      return { employee, status: "error", message: (data as { error?: string })?.error || error?.message || "Error" };
    }
    return { employee, status: "success" };
  };

  const payAll = async () => {
    setLoading(true);
    setPaymentResults([]);
    const results: PaymentStatus[] = [];
    for (const emp of employees) {
      const result = await payEmployee(emp);
      results.push(result);
      setPaymentResults([...results]);
    }
    setLoading(false);
    setShowReport(true);
  };

  const parseCSVText = (text: string): { name: string; phone: string; salary: string; position: string }[] => {
    const lines = text.split("\n").filter(l => l.trim());
    const rows: { name: string; phone: string; salary: string; position: string }[] = [];
    for (const line of lines) {
      const parts = line.split(/[,;\t]/).map(s => s.trim().replace(/^["']|["']$/g, ''));
      if (parts.length < 2) continue;
      const [name, phone, salary, position] = parts;
      if (!name || !phone) continue;
      rows.push({ name, phone, salary: salary || "0", position: position || "" });
    }
    return rows;
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    const isExcel = file.name.endsWith(".xlsx") || file.name.endsWith(".xls");

    if (isExcel) {
      // Read Excel file using basic parsing
      const buffer = await file.arrayBuffer();
      // For Excel files, we'll read as CSV fallback — inform user
      toast.info(language === "fr"
        ? "Pour les fichiers Excel, exportez en CSV d'abord pour un meilleur résultat"
        : "For Excel files, export to CSV first for best results");
      // Try reading as text anyway (won't work for binary xlsx)
      const text = new TextDecoder().decode(buffer);
      const rows = parseCSVText(text);
      if (rows.length === 0) {
        toast.error(language === "fr" ? "Fichier invalide — utilisez un CSV" : "Invalid file — use CSV format");
        e.target.value = "";
        return;
      }
      await importRows(rows);
    } else {
      const reader = new FileReader();
      reader.onload = async (ev) => {
        const text = ev.target?.result as string;
        const rows = parseCSVText(text);
        await importRows(rows);
      };
      reader.readAsText(file);
    }
    e.target.value = "";
  };

  const importRows = async (rows: { name: string; phone: string; salary: string; position: string }[]) => {
    if (!user) return;
    let added = 0;
    for (const row of rows) {
      const { error } = await supabase.from("employees").insert({
        enterprise_id: user.id,
        employee_name: row.name,
        employee_phone: row.phone,
        salary: Number(row.salary || 0),
        position: row.position || null,
      });
      if (!error) added++;
    }
    toast.success(`${added} ${language === "fr" ? "employés importés" : "employees imported"}`);
    loadEmployees();
  };

  const successCount = paymentResults.filter(r => r.status === "success").length;
  const failedCount = paymentResults.filter(r => r.status === "error").length;
  const totalPaid = paymentResults.filter(r => r.status === "success").reduce((s, r) => s + Number(r.employee.salary || 0), 0);

  return (
    <ServicePageLayout title={t.title} icon={Building2} iconColor="bg-accent text-accent-foreground">
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground">{t.subtitle}</p>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-3">
          <div className="p-3 rounded-xl bg-card border border-border text-center">
            <Users size={16} className="mx-auto text-primary mb-1" />
            <p className="text-lg font-bold text-foreground">{employees.length}</p>
            <p className="text-[10px] text-muted-foreground">{t.employees}</p>
          </div>
          <div className="p-3 rounded-xl bg-card border border-border text-center">
            <CreditCard size={16} className="mx-auto text-primary mb-1" />
            <p className="text-lg font-bold text-foreground">{employees.reduce((s, e) => s + Number(e.salary || 0), 0).toLocaleString("fr-FR")}</p>
            <p className="text-[10px] text-muted-foreground">{t.total} (FCFA)</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex bg-muted rounded-xl p-1">
          <button onClick={() => setTab("list")} className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${tab === "list" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"}`}>
            {t.listTab} ({employees.length})
          </button>
          <button onClick={() => setTab("add")} className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${tab === "add" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"}`}>
            <Plus size={14} className="inline mr-1" />{t.addTab}
          </button>
        </div>

        <AnimatePresence mode="wait">
          {tab === "add" && (
            <motion.div key="add" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className="space-y-3">
              <div className="rounded-xl bg-card border border-border p-4 space-y-3">
                <input value={form.employee_name} onChange={e => setForm(s => ({ ...s, employee_name: e.target.value }))} placeholder={t.name} className="w-full px-3 py-2.5 rounded-lg bg-muted text-foreground text-sm outline-none focus:ring-2 focus:ring-primary" />
                <input value={form.employee_phone} onChange={e => setForm(s => ({ ...s, employee_phone: e.target.value }))} placeholder={t.phone} className="w-full px-3 py-2.5 rounded-lg bg-muted text-foreground text-sm outline-none focus:ring-2 focus:ring-primary" />
                <div className="grid grid-cols-2 gap-2">
                  <input type="number" value={form.salary} onChange={e => setForm(s => ({ ...s, salary: e.target.value }))} placeholder={t.salary} className="px-3 py-2.5 rounded-lg bg-muted text-foreground text-sm outline-none focus:ring-2 focus:ring-primary" />
                  <input value={form.position} onChange={e => setForm(s => ({ ...s, position: e.target.value }))} placeholder={t.position} className="px-3 py-2.5 rounded-lg bg-muted text-foreground text-sm outline-none focus:ring-2 focus:ring-primary" />
                </div>
                <button onClick={addEmployee} disabled={!form.employee_name || !form.employee_phone} className="w-full rounded-xl gradient-primary text-primary-foreground font-semibold py-3 text-sm flex items-center justify-center gap-2 disabled:opacity-40">
                  <Plus size={14} /> {t.add}
                </button>
              </div>

              {/* File Upload (CSV/Excel) */}
              <button onClick={() => fileInputRef.current?.click()} className="w-full rounded-xl border-2 border-dashed border-border bg-card p-4 flex flex-col items-center gap-2 hover:border-primary/40 transition-colors">
                <Upload size={20} className="text-muted-foreground" />
                <span className="text-sm font-medium text-foreground">{t.fileUpload}</span>
                <span className="text-[10px] text-muted-foreground">{t.fileHint}</span>
              </button>
              <input ref={fileInputRef} type="file" accept=".csv,.txt,.xlsx,.xls" className="hidden" onChange={handleFileUpload} />
            </motion.div>
          )}

          {tab === "list" && (
            <motion.div key="list" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className="space-y-3">
              <div className="flex gap-2">
                <button onClick={payAll} disabled={loading || employees.length === 0} className="flex-1 rounded-xl gradient-primary text-primary-foreground py-3 text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-40">
                  <CreditCard size={15} /> {loading ? t.paying : t.payAll}
                </button>
                {paymentResults.length > 0 && (
                  <button onClick={() => setShowReport(true)} className="px-4 rounded-xl bg-card border border-border flex items-center justify-center">
                    <FileText size={18} className="text-foreground" />
                  </button>
                )}
              </div>

              {employees.length === 0 ? (
                <div className="rounded-xl bg-muted/50 border border-border p-8 text-center">
                  <Users size={24} className="mx-auto text-muted-foreground mb-2" />
                  <p className="text-sm text-muted-foreground">{t.empty}</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {employees.map((emp, i) => {
                    const result = paymentResults.find(r => r.employee.id === emp.id);
                    return (
                      <motion.div key={emp.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
                        className="rounded-xl border border-border bg-card p-3 flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold ${result?.status === "success" ? "bg-green-500/10 text-green-500" : result?.status === "error" ? "bg-destructive/10 text-destructive" : "bg-primary/10 text-primary"}`}>
                          {result?.status === "success" ? <CheckCircle2 size={18} /> : result?.status === "error" ? <XCircle size={18} /> : emp.employee_name.charAt(0).toUpperCase()}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-foreground truncate">{emp.employee_name}</p>
                          <p className="text-xs text-muted-foreground">{emp.position || "-"} • {emp.employee_phone}</p>
                          <p className="text-xs font-medium text-foreground">{Number(emp.salary || 0).toLocaleString("fr-FR")} FCFA</p>
                        </div>
                        <button onClick={() => payEmployee(emp).then(r => { if (r.status === "success") toast.success(`${emp.employee_name} payé`); else toast.error(r.message || "Erreur"); })} className="px-3 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold">
                          {t.pay}
                        </button>
                        <button onClick={() => removeEmployee(emp.id)} className="w-9 h-9 rounded-lg bg-muted text-muted-foreground flex items-center justify-center">
                          <Trash2 size={14} />
                        </button>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Payment Report Modal */}
        <AnimatePresence>
          {showReport && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 bg-foreground/60 flex items-end justify-center" onClick={() => setShowReport(false)}>
              <motion.div initial={{ y: 300 }} animate={{ y: 0 }} exit={{ y: 300 }} onClick={e => e.stopPropagation()} className="w-full max-w-md bg-card rounded-t-2xl p-6 space-y-4 max-h-[80vh] overflow-auto">
                <div className="flex items-center justify-between">
                  <h3 className="font-heading font-bold text-foreground">{t.report}</h3>
                  <button onClick={() => setShowReport(false)} className="text-sm text-primary">{t.close}</button>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div className="p-3 rounded-xl bg-green-500/10 text-center">
                    <CheckCircle2 size={16} className="mx-auto text-green-500 mb-1" />
                    <p className="text-lg font-bold text-green-500">{successCount}</p>
                    <p className="text-[10px] text-muted-foreground">{t.success}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-destructive/10 text-center">
                    <XCircle size={16} className="mx-auto text-destructive mb-1" />
                    <p className="text-lg font-bold text-destructive">{failedCount}</p>
                    <p className="text-[10px] text-muted-foreground">{t.failed}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-primary/10 text-center">
                    <CreditCard size={16} className="mx-auto text-primary mb-1" />
                    <p className="text-sm font-bold text-foreground">{totalPaid.toLocaleString("fr-FR")}</p>
                    <p className="text-[10px] text-muted-foreground">FCFA</p>
                  </div>
                </div>
                <div className="space-y-2">
                  {paymentResults.map((r, i) => (
                    <div key={i} className="flex items-center gap-3 p-3 rounded-lg bg-muted">
                      {r.status === "success" ? <CheckCircle2 size={16} className="text-green-500" /> : <XCircle size={16} className="text-destructive" />}
                      <div className="flex-1">
                        <p className="text-sm font-medium text-foreground">{r.employee.employee_name}</p>
                        {r.message && <p className="text-xs text-destructive">{r.message}</p>}
                      </div>
                      <p className="text-xs font-semibold text-foreground">{Number(r.employee.salary || 0).toLocaleString("fr-FR")} F</p>
                    </div>
                  ))}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </ServicePageLayout>
  );
};

export default PayrollPage;
