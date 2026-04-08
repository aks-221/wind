import { useEffect, useCallback } from "react";
import { useNotificationStore, notifyVaultReminder } from "@/stores/notificationStore";

const LAST_REMINDER_KEY = "wind_last_weekly_reminder";

/**
 * Checks if it's time to show the weekly savings reminder
 * based on user preferences stored in notification settings.
 */
export const useWeeklyReminder = () => {
  const { settings } = useNotificationStore();

  const checkReminder = useCallback(() => {
    if (!settings.weeklyReminder) return;

    const now = new Date();
    const currentDay = now.getDay();
    const currentTime = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    
    // Check if it's the right day
    if (currentDay !== settings.weeklyReminderDay) return;
    
    // Check if it's within 5 minutes of the reminder time
    const [targetHour, targetMin] = settings.weeklyReminderTime.split(":").map(Number);
    const targetMinutes = targetHour * 60 + targetMin;
    const currentMinutes = now.getHours() * 60 + now.getMinutes();
    
    if (Math.abs(currentMinutes - targetMinutes) > 5) return;
    
    // Check if we already showed a reminder today
    const lastReminder = localStorage.getItem(LAST_REMINDER_KEY);
    const today = now.toISOString().split("T")[0];
    
    if (lastReminder === today) return;
    
    // Show the reminder
    notifyVaultReminder();
    localStorage.setItem(LAST_REMINDER_KEY, today);
  }, [settings.weeklyReminder, settings.weeklyReminderDay, settings.weeklyReminderTime]);

  useEffect(() => {
    // Check immediately on mount
    checkReminder();
    
    // Check every minute
    const interval = setInterval(checkReminder, 60000);
    
    return () => clearInterval(interval);
  }, [checkReminder]);
};
