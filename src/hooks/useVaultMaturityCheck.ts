import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useNotificationStore } from "@/stores/notificationStore";

/**
 * On mount, checks if any locked vaults have reached maturity
 * and sends a notification for each one.
 */
export const useVaultMaturityCheck = () => {
  const { user } = useAuth();
  const addNotification = useNotificationStore((s) => s.addNotification);

  useEffect(() => {
    if (!user) return;

    const checkMatured = async () => {
      const { data } = await supabase
        .from("vault_savings")
        .select("id, name, amount, maturity_date")
        .eq("user_id", user.id)
        .eq("status", "active")
        .eq("is_locked", true)
        .lte("maturity_date", new Date().toISOString());

      if (data && data.length > 0) {
        // Check which ones we already notified (stored in sessionStorage)
        const notifiedKey = `vault_maturity_notified_${user.id}`;
        const alreadyNotified: string[] = JSON.parse(sessionStorage.getItem(notifiedKey) || "[]");

        const newMatured = data.filter((v) => !alreadyNotified.includes(v.id));
        if (newMatured.length > 0) {
          newMatured.forEach((v) => {
            addNotification({
              type: "vault",
              title: "Coffre arrivé à maturité 🎉",
              desc: `"${v.name}" — ${Number(v.amount).toLocaleString("fr-FR")} FCFA prêts à retirer`,
              time: "À l'instant",
              read: false,
            });
          });
          sessionStorage.setItem(
            notifiedKey,
            JSON.stringify([...alreadyNotified, ...newMatured.map((v) => v.id)])
          );
        }
      }
    };

    checkMatured();
  }, [user, addNotification]);
};
