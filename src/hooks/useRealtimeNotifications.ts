import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useNotificationStore } from "@/stores/notificationStore";

/**
 * Listens for realtime changes on transactions & vault_savings
 * and triggers in-app + browser push notifications.
 */
export const useRealtimeNotifications = () => {
  const { user } = useAuth();
  const addNotification = useNotificationStore((s) => s.addNotification);

  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel("user-realtime-notifications")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "transactions",
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          const tx = payload.new as any;
          // Only notify for received transfers (sent ones are triggered by the user)
          if (tx.type === "received") {
            addNotification({
              type: "transfer",
              title: "Transfert reçu 💸",
              desc: tx.description || `+${Number(tx.amount).toLocaleString("fr-FR")} FCFA reçus`,
              time: "À l'instant",
              read: false,
            });
          }
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "vault_savings",
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          const vault = payload.new as any;
          const old = payload.old as any;

          // Notify when a vault becomes matured (status still active, maturity_date just passed)
          if (
            vault.status === "active" &&
            vault.is_locked &&
            vault.maturity_date &&
            new Date(vault.maturity_date) <= new Date()
          ) {
            addNotification({
              type: "vault",
              title: "Coffre arrivé à maturité 🎉",
              desc: `Votre coffre "${vault.name}" est prêt à être retiré — ${Number(vault.amount).toLocaleString("fr-FR")} FCFA`,
              time: "À l'instant",
              read: false,
            });
          }

          // Notify on successful withdrawal
          if (old?.status === "active" && vault.status === "withdrawn") {
            addNotification({
              type: "vault",
              title: "Retrait coffre effectué ✅",
              desc: `${Number(vault.amount).toLocaleString("fr-FR")} FCFA crédités depuis "${vault.name}"`,
              time: "À l'instant",
              read: false,
            });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, addNotification]);
};
