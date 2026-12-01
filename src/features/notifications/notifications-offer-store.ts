import { create } from 'zustand';

/** Why the notifications screen is offered: after a rental request or after a new car. */
export type NotificationsOfferReason = 'rental' | 'vehicle';

type NotificationsOfferState = {
  pending: NotificationsOfferReason | null;
  offer: (reason: NotificationsOfferReason) => void;
  clear: () => void;
};

// Kept in memory only: an offer not shown before the app closes is made at the next request.
export const useNotificationsOfferStore = create<NotificationsOfferState>()((set) => ({
  pending: null,
  offer: (reason) => set({ pending: reason }),
  clear: () => set({ pending: null }),
}));
