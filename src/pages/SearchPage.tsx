import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Search, ArrowUpRight, ArrowDownLeft, Phone, ShoppingBag, User, Lock, PiggyBank, Sparkles, Clock, TrendingUp, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Command, CommandInput, CommandList, CommandEmpty, CommandGroup, CommandItem } from "@/components/ui/command";

interface Transaction {
  id: string;
  type: string;
  description: string | null;
  amount: number;
  created_at: string;
  category: string;
  recipient: string | null;
}

interface Vault {
  id: string;
  name: string;
  amount: number;
  category: string;
  status: string;
}

interface Contact {
  id: string;
  name: string;
  phone: string;
}

const iconMap: Record<string, any> = { 
  sent: ArrowUpRight, 
  received: ArrowDownLeft, 
  airtime: Phone, 
  payment: ShoppingBag 
};

const colorMap: Record<string, string> = { 
  sent: "bg-destructive/10 text-destructive", 
  received: "bg-success/10 text-success", 
  airtime: "bg-primary/10 text-primary", 
  payment: "bg-secondary/20 text-gold-dark" 
};

const categoryBadgeMap: Record<string, { label: string; color: string }> = {
  transfer: { label: "Transfert", color: "bg-primary/10 text-primary" },
  airtime: { label: "Airtime", color: "bg-accent/20 text-accent-foreground" },
  transport: { label: "Transport", color: "bg-success/10 text-success" },
  food: { label: "Alimentation", color: "bg-orange-100 text-orange-600" },
  bills: { label: "Factures", color: "bg-destructive/10 text-destructive" },
  rewards: { label: "Récompense", color: "bg-primary/10 text-primary" },
  referral: { label: "Parrainage", color: "bg-success/10 text-success" },
  other: { label: "Autre", color: "bg-muted text-muted-foreground" },
};

// Quick suggestions
const quickSuggestions = [
  { label: "Transferts reçus", query: "received", icon: ArrowDownLeft, color: "text-success" },
  { label: "Transferts envoyés", query: "sent", icon: ArrowUpRight, color: "text-destructive" },
  { label: "Recharges", query: "airtime", icon: Phone, color: "text-primary" },
  { label: "Mes coffres", query: "vault", icon: Lock, color: "text-muted-foreground" },
];

// Mock contacts (in real app, would come from database/contacts)
const mockContacts: Contact[] = [
  { id: "c1", name: "Amadou Diallo", phone: "+221 77 123 4567" },
  { id: "c2", name: "Fatou Sow", phone: "+221 78 234 5678" },
  { id: "c3", name: "Moussa Ndiaye", phone: "+221 77 345 6789" },
  { id: "c4", name: "Aïssatou Diop", phone: "+221 76 456 7890" },
  { id: "c5", name: "Ibrahima Faye", phone: "+221 77 567 8901" },
];

const SearchPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<string>("all");
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [vaults, setVaults] = useState<Vault[]>([]);
  const [loading, setLoading] = useState(true);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);

  // Load data
  useEffect(() => {
    const loadData = async () => {
      if (!user) {
        setLoading(false);
        return;
      }

      const [txRes, vaultRes] = await Promise.all([
        supabase
          .from("transactions")
          .select("*")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(100),
        supabase
          .from("vault_savings")
          .select("*")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false }),
      ]);

      if (txRes.data) setTransactions(txRes.data);
      if (vaultRes.data) setVaults(vaultRes.data.map(v => ({
        id: v.id,
        name: v.name,
        amount: Number(v.amount),
        category: v.category,
        status: v.status,
      })));
      
      setLoading(false);
    };

    loadData();

    // Load recent searches from localStorage
    try {
      const saved = localStorage.getItem("wind_recent_searches");
      if (saved) setRecentSearches(JSON.parse(saved));
    } catch {}
  }, [user]);

  // Save search to recent
  const saveSearch = (term: string) => {
    if (!term.trim()) return;
    const updated = [term, ...recentSearches.filter(s => s !== term)].slice(0, 5);
    setRecentSearches(updated);
    localStorage.setItem("wind_recent_searches", JSON.stringify(updated));
  };

  // Filter results
  const filteredTransactions = useMemo(() => {
    if (!query.trim() && filter === "all") return transactions.slice(0, 10);
    
    let list = transactions;
    const q = query.toLowerCase();

    if (filter !== "all" && filter !== "vault" && filter !== "contact") {
      list = list.filter(t => t.type === filter);
    }

    if (q) {
      list = list.filter(t =>
        (t.description || "").toLowerCase().includes(q) ||
        (t.recipient || "").toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.type.toLowerCase().includes(q) ||
        String(t.amount).includes(q)
      );
    }

    return list.slice(0, 20);
  }, [transactions, query, filter]);

  const filteredVaults = useMemo(() => {
    if (filter !== "all" && filter !== "vault") return [];
    if (!query.trim()) return vaults.slice(0, 5);
    
    const q = query.toLowerCase();
    return vaults.filter(v =>
      v.name.toLowerCase().includes(q) ||
      v.category.toLowerCase().includes(q) ||
      String(v.amount).includes(q)
    ).slice(0, 10);
  }, [vaults, query, filter]);

  const filteredContacts = useMemo(() => {
    if (filter !== "all" && filter !== "contact") return [];
    if (!query.trim()) return [];
    
    const q = query.toLowerCase();
    return mockContacts.filter(c =>
      c.name.toLowerCase().includes(q) ||
      c.phone.includes(q)
    ).slice(0, 5);
  }, [query, filter]);

  const hasResults = filteredTransactions.length > 0 || filteredVaults.length > 0 || filteredContacts.length > 0;

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    
    if (days === 0) return `Aujourd'hui, ${d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}`;
    if (days === 1) return `Hier, ${d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}`;
    return d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
  };

  const handleQuickSuggestion = (suggestion: typeof quickSuggestions[0]) => {
    if (suggestion.query === "vault") {
      setFilter("vault");
      setQuery("");
    } else {
      setFilter(suggestion.query);
      setQuery("");
    }
    saveSearch(suggestion.label);
  };

  const clearSearch = () => {
    setQuery("");
    setFilter("all");
  };

  return (
    <div className="min-h-screen bg-background max-w-md mx-auto">
      <div className="px-5 pt-6 pb-4 sticky top-0 bg-background/80 backdrop-blur-lg z-40">
        <div className="flex items-center gap-3 mb-4">
          <button onClick={() => navigate("/")} className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center">
            <ArrowLeft size={18} className="text-foreground" />
          </button>
          <div className="flex-1 relative">
            <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Rechercher transactions, coffres, contacts..."
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                if (filter !== "all") setFilter("all");
              }}
              onBlur={() => query && saveSearch(query)}
              autoFocus
              className="w-full pl-11 pr-10 py-3 rounded-xl bg-muted border-0 text-foreground placeholder:text-muted-foreground/50 focus:ring-2 focus:ring-primary outline-none text-sm"
            />
            {query && (
              <button onClick={clearSearch} className="absolute right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-muted-foreground/20 flex items-center justify-center">
                <X size={12} className="text-muted-foreground" />
              </button>
            )}
          </div>
        </div>

        {/* Quick suggestions */}
        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
          <button
            onClick={() => setFilter("all")}
            className={`px-4 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all flex items-center gap-1.5 ${
              filter === "all" ? "gradient-primary text-primary-foreground" : "bg-muted text-muted-foreground"
            }`}
          >
            <Sparkles size={12} />
            Tout
          </button>
          {quickSuggestions.map((s) => (
            <button
              key={s.query}
              onClick={() => handleQuickSuggestion(s)}
              className={`px-4 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all flex items-center gap-1.5 ${
                filter === s.query ? "gradient-primary text-primary-foreground" : "bg-muted text-muted-foreground"
              }`}
            >
              <s.icon size={12} className={filter === s.query ? "" : s.color} />
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div className="px-5 pb-8">
        {loading ? (
          <div className="space-y-3 pt-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-16 rounded-xl bg-muted animate-pulse" />
            ))}
          </div>
        ) : !query && filter === "all" ? (
          <div className="space-y-6 pt-4">
            {/* Recent searches */}
            {recentSearches.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3 flex items-center gap-2">
                  <Clock size={12} />
                  Recherches récentes
                </h3>
                <div className="flex flex-wrap gap-2">
                  {recentSearches.map((term, i) => (
                    <button
                      key={i}
                      onClick={() => setQuery(term)}
                      className="px-3 py-1.5 rounded-lg bg-muted text-foreground text-xs hover:bg-muted/80 transition-colors"
                    >
                      {term}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Recent transactions */}
            <div>
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3 flex items-center gap-2">
                <TrendingUp size={12} />
                Transactions récentes
              </h3>
              {filteredTransactions.slice(0, 5).map((tx, i) => {
                const Icon = iconMap[tx.type] || ShoppingBag;
                const badge = categoryBadgeMap[tx.category] || categoryBadgeMap.other;
                return (
                  <motion.div
                    key={tx.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.03 }}
                    onClick={() => navigate(`/history?tx=${tx.id}`)}
                    className="flex items-center gap-3 p-3 rounded-xl hover:bg-muted/50 transition-colors cursor-pointer"
                  >
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${colorMap[tx.type] || "bg-muted"}`}>
                      <Icon size={18} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{tx.description || tx.category}</p>
                      <div className="flex items-center gap-2">
                        <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${badge.color}`}>{badge.label}</span>
                        <span className="text-xs text-muted-foreground">{formatDate(tx.created_at)}</span>
                      </div>
                    </div>
                    <span className={`text-sm font-semibold ${tx.type === "received" ? "text-success" : "text-foreground"}`}>
                      {tx.type === "received" ? "+" : "-"}{Number(tx.amount).toLocaleString()}
                    </span>
                  </motion.div>
                );
              })}
            </div>
          </div>
        ) : !hasResults ? (
          <div className="text-center py-16">
            <Search size={40} className="mx-auto text-muted-foreground/30 mb-3" />
            <p className="text-muted-foreground">Aucun résultat pour "{query}"</p>
            <p className="text-xs text-muted-foreground/60 mt-1">Essayez une autre recherche</p>
          </div>
        ) : (
          <div className="space-y-6 pt-4">
            {/* Contacts results */}
            {filteredContacts.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3 flex items-center gap-2">
                  <User size={12} />
                  Contacts ({filteredContacts.length})
                </h3>
                {filteredContacts.map((contact, i) => (
                  <motion.div
                    key={contact.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.03 }}
                    onClick={() => navigate(`/send?phone=${encodeURIComponent(contact.phone)}`)}
                    className="flex items-center gap-3 p-3 rounded-xl hover:bg-muted/50 transition-colors cursor-pointer"
                  >
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                      <User size={18} className="text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground">{contact.name}</p>
                      <p className="text-xs text-muted-foreground">{contact.phone}</p>
                    </div>
                    <button className="px-3 py-1.5 rounded-lg bg-primary/10 text-primary text-xs font-medium">
                      Envoyer
                    </button>
                  </motion.div>
                ))}
              </div>
            )}

            {/* Vaults results */}
            {filteredVaults.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3 flex items-center gap-2">
                  <Lock size={12} />
                  Coffres ({filteredVaults.length})
                </h3>
                {filteredVaults.map((vault, i) => (
                  <motion.div
                    key={vault.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.03 }}
                    onClick={() => navigate("/vault")}
                    className="flex items-center gap-3 p-3 rounded-xl hover:bg-muted/50 transition-colors cursor-pointer"
                  >
                    <div className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center">
                      <PiggyBank size={18} className="text-muted-foreground" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{vault.name}</p>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${vault.status === "active" ? "bg-success/10 text-success" : "bg-muted text-muted-foreground"}`}>
                        {vault.status === "active" ? "Actif" : "Retiré"}
                      </span>
                    </div>
                    <span className="text-sm font-semibold text-foreground">
                      {vault.amount.toLocaleString()} F
                    </span>
                  </motion.div>
                ))}
              </div>
            )}

            {/* Transactions results */}
            {filteredTransactions.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3 flex items-center gap-2">
                  <TrendingUp size={12} />
                  Transactions ({filteredTransactions.length})
                </h3>
                {filteredTransactions.map((tx, i) => {
                  const Icon = iconMap[tx.type] || ShoppingBag;
                  const badge = categoryBadgeMap[tx.category] || categoryBadgeMap.other;
                  return (
                    <motion.div
                      key={tx.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: i * 0.03 }}
                      onClick={() => navigate(`/history?tx=${tx.id}`)}
                      className="flex items-center gap-3 p-3 rounded-xl hover:bg-muted/50 transition-colors cursor-pointer"
                    >
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${colorMap[tx.type] || "bg-muted"}`}>
                        <Icon size={18} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">{tx.description || tx.category}</p>
                        <div className="flex items-center gap-2">
                          <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${badge.color}`}>{badge.label}</span>
                          <span className="text-xs text-muted-foreground">{formatDate(tx.created_at)}</span>
                        </div>
                      </div>
                      <span className={`text-sm font-semibold ${tx.type === "received" ? "text-success" : "text-foreground"}`}>
                        {tx.type === "received" ? "+" : "-"}{Number(tx.amount).toLocaleString()}
                      </span>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default SearchPage;
