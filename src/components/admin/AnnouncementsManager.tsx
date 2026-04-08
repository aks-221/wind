import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Pencil, Trash2, Eye, EyeOff, GripVertical, X, Save, Megaphone } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useLanguageStore } from "@/stores/languageStore";
import { toast } from "sonner";

interface Announcement {
  id: string;
  title: string;
  title_en: string;
  description: string;
  description_en: string;
  emoji: string;
  type: string;
  link: string;
  is_active: boolean;
  sort_order: number;
}

const EMOJI_OPTIONS = ["📢", "🎉", "🔥", "💰", "🎁", "⚡", "🚀", "💳", "🏦", "📱", "🛡️", "✨"];
const TYPE_OPTIONS = ["promo", "info", "update", "alert"];

const AnnouncementsManager = () => {
  const { language } = useLanguageStore();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    title: "", title_en: "", description: "", description_en: "",
    emoji: "📢", type: "promo", link: "", is_active: true, sort_order: 0,
  });

  const t = language === "fr" ? {
    title: "Gestion des annonces",
    add: "Nouvelle annonce",
    edit: "Modifier",
    delete: "Supprimer",
    save: "Enregistrer",
    cancel: "Annuler",
    titleFr: "Titre (FR)",
    titleEn: "Titre (EN)",
    descFr: "Description (FR)",
    descEn: "Description (EN)",
    link: "Lien",
    type: "Type",
    emoji: "Emoji",
    active: "Active",
    inactive: "Inactive",
    order: "Ordre",
    noAnnouncements: "Aucune annonce",
    confirmDelete: "Supprimer cette annonce ?",
    created: "Annonce créée",
    updated: "Annonce mise à jour",
    deleted: "Annonce supprimée",
  } : {
    title: "Announcements Management",
    add: "New announcement",
    edit: "Edit",
    delete: "Delete",
    save: "Save",
    cancel: "Cancel",
    titleFr: "Title (FR)",
    titleEn: "Title (EN)",
    descFr: "Description (FR)",
    descEn: "Description (EN)",
    link: "Link",
    type: "Type",
    emoji: "Emoji",
    active: "Active",
    inactive: "Inactive",
    order: "Order",
    noAnnouncements: "No announcements",
    confirmDelete: "Delete this announcement?",
    created: "Announcement created",
    updated: "Announcement updated",
    deleted: "Announcement deleted",
  };

  const fetchAnnouncements = async () => {
    setLoading(true);
    const { data } = await supabase.from("announcements").select("*").order("sort_order");
    if (data) setAnnouncements(data);
    setLoading(false);
  };

  useEffect(() => { fetchAnnouncements(); }, []);

  const resetForm = () => {
    setForm({ title: "", title_en: "", description: "", description_en: "", emoji: "📢", type: "promo", link: "", is_active: true, sort_order: 0 });
    setEditingId(null);
    setShowForm(false);
  };

  const startEdit = (a: Announcement) => {
    setForm({
      title: a.title, title_en: a.title_en, description: a.description,
      description_en: a.description_en, emoji: a.emoji, type: a.type,
      link: a.link, is_active: a.is_active, sort_order: a.sort_order,
    });
    setEditingId(a.id);
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!form.title || !form.description) {
      toast.error(language === "fr" ? "Titre et description requis" : "Title and description required");
      return;
    }

    if (editingId) {
      const { error } = await supabase.from("announcements").update({
        ...form, updated_at: new Date().toISOString(),
      }).eq("id", editingId);
      if (error) { toast.error(error.message); return; }
      toast.success(t.updated);
    } else {
      const { error } = await supabase.from("announcements").insert({
        ...form, title_en: form.title_en || form.title,
        description_en: form.description_en || form.description,
        link: form.link || "#",
      });
      if (error) { toast.error(error.message); return; }
      toast.success(t.created);
    }
    resetForm();
    fetchAnnouncements();
  };

  const toggleActive = async (id: string, current: boolean) => {
    await supabase.from("announcements").update({ is_active: !current }).eq("id", id);
    fetchAnnouncements();
  };

  const handleDelete = async (id: string) => {
    if (!confirm(t.confirmDelete)) return;
    await supabase.from("announcements").delete().eq("id", id);
    toast.success(t.deleted);
    fetchAnnouncements();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Megaphone size={16} className="text-primary" />
          <h3 className="text-sm font-heading font-semibold text-foreground">{t.title}</h3>
        </div>
        <button
          onClick={() => { resetForm(); setShowForm(true); }}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-medium"
        >
          <Plus size={12} /> {t.add}
        </button>
      </div>

      {/* Form */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="p-4 rounded-xl bg-card border border-primary/20 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <input
                  value={form.title} onChange={e => setForm({ ...form, title: e.target.value })}
                  placeholder={t.titleFr}
                  className="px-3 py-2 rounded-lg bg-muted text-sm text-foreground placeholder:text-muted-foreground/50 border-0 outline-none focus:ring-2 focus:ring-primary"
                />
                <input
                  value={form.title_en} onChange={e => setForm({ ...form, title_en: e.target.value })}
                  placeholder={t.titleEn}
                  className="px-3 py-2 rounded-lg bg-muted text-sm text-foreground placeholder:text-muted-foreground/50 border-0 outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <textarea
                value={form.description} onChange={e => setForm({ ...form, description: e.target.value })}
                placeholder={t.descFr} rows={2}
                className="w-full px-3 py-2 rounded-lg bg-muted text-sm text-foreground placeholder:text-muted-foreground/50 border-0 outline-none focus:ring-2 focus:ring-primary resize-none"
              />
              <textarea
                value={form.description_en} onChange={e => setForm({ ...form, description_en: e.target.value })}
                placeholder={t.descEn} rows={2}
                className="w-full px-3 py-2 rounded-lg bg-muted text-sm text-foreground placeholder:text-muted-foreground/50 border-0 outline-none focus:ring-2 focus:ring-primary resize-none"
              />
              <input
                value={form.link} onChange={e => setForm({ ...form, link: e.target.value })}
                placeholder={t.link}
                className="w-full px-3 py-2 rounded-lg bg-muted text-sm text-foreground placeholder:text-muted-foreground/50 border-0 outline-none focus:ring-2 focus:ring-primary"
              />
              <div className="flex items-center gap-3 flex-wrap">
                <div className="flex gap-1">
                  {EMOJI_OPTIONS.map(e => (
                    <button key={e} onClick={() => setForm({ ...form, emoji: e })}
                      className={`w-8 h-8 rounded-lg text-base flex items-center justify-center transition-colors ${form.emoji === e ? "bg-primary/20 ring-2 ring-primary" : "bg-muted hover:bg-muted/80"}`}
                    >{e}</button>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <select value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}
                  className="px-3 py-2 rounded-lg bg-muted text-sm text-foreground border-0 outline-none">
                  {TYPE_OPTIONS.map(tp => <option key={tp} value={tp}>{tp}</option>)}
                </select>
                <input
                  type="number" value={form.sort_order}
                  onChange={e => setForm({ ...form, sort_order: parseInt(e.target.value) || 0 })}
                  placeholder={t.order}
                  className="w-20 px-3 py-2 rounded-lg bg-muted text-sm text-foreground border-0 outline-none"
                />
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={form.is_active}
                    onChange={e => setForm({ ...form, is_active: e.target.checked })}
                    className="w-4 h-4 rounded accent-primary" />
                  <span className="text-xs text-foreground">{t.active}</span>
                </label>
              </div>
              <div className="flex gap-2 justify-end">
                <button onClick={resetForm}
                  className="px-4 py-2 rounded-lg bg-muted text-foreground text-xs font-medium">
                  {t.cancel}
                </button>
                <button onClick={handleSave}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-medium">
                  <Save size={12} /> {t.save}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* List */}
      {loading ? (
        <div className="flex justify-center py-8">
          <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      ) : announcements.length === 0 ? (
        <div className="text-center py-8">
          <Megaphone size={28} className="mx-auto text-muted-foreground mb-2" />
          <p className="text-sm text-muted-foreground">{t.noAnnouncements}</p>
        </div>
      ) : (
        <div className="space-y-2">
          {announcements.map((a, i) => (
            <motion.div
              key={a.id}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03 }}
              className={`p-3 rounded-xl border transition-colors ${a.is_active ? "bg-card border-border" : "bg-muted/50 border-border/50 opacity-60"}`}
            >
              <div className="flex items-center gap-3">
                <span className="text-xl">{a.emoji}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">
                    {language === "fr" ? a.title : a.title_en}
                  </p>
                  <p className="text-[10px] text-muted-foreground truncate">
                    {language === "fr" ? a.description : a.description_en}
                  </p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-primary/10 text-primary font-medium">{a.type}</span>
                    <span className="text-[10px] text-muted-foreground">#{a.sort_order}</span>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button onClick={() => toggleActive(a.id, a.is_active)}
                    className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center hover:bg-muted/80">
                    {a.is_active ? <Eye size={14} className="text-success" /> : <EyeOff size={14} className="text-muted-foreground" />}
                  </button>
                  <button onClick={() => startEdit(a)}
                    className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center hover:bg-muted/80">
                    <Pencil size={14} className="text-foreground" />
                  </button>
                  <button onClick={() => handleDelete(a.id)}
                    className="w-8 h-8 rounded-lg bg-destructive/10 flex items-center justify-center hover:bg-destructive/20">
                    <Trash2 size={14} className="text-destructive" />
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AnnouncementsManager;
