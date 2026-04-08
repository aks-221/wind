import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface Ticket {
  id: string;
  type: "bus" | "brt" | "ter";
  from: string;
  to: string;
  price: number;
  date: string;
  time: string;
}

interface TicketStore {
  tickets: Ticket[];
  addTicket: (ticket: Omit<Ticket, "id" | "date" | "time">) => Ticket;
}

export const useTicketStore = create<TicketStore>()(
  persist(
    (set, get) => ({
      tickets: [],
      addTicket: (t) => {
        const ticket: Ticket = {
          ...t,
          id: Math.random().toString(36).substring(2, 8).toUpperCase(),
          date: new Date().toLocaleDateString("fr-FR"),
          time: new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }),
        };
        set((state) => ({ tickets: [ticket, ...state.tickets] }));
        return ticket;
      },
    }),
    { name: "wind-tickets" }
  )
);
