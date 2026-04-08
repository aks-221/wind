import { create } from "zustand";

interface ThemeStore {
  isDark: boolean;
  toggle: () => void;
}

export const useThemeStore = create<ThemeStore>((set) => ({
  isDark: localStorage.getItem("wind_dark") === "true",
  toggle: () => set((state) => {
    const newDark = !state.isDark;
    localStorage.setItem("wind_dark", String(newDark));
    if (newDark) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
    return { isDark: newDark };
  }),
}));

// Initialize on load
if (localStorage.getItem("wind_dark") === "true") {
  document.documentElement.classList.add("dark");
}
