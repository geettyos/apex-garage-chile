/* Estado de interfaz no persistente: orden de ventanas, hoja móvil, tarjetas. */
import { create } from 'zustand';
import type { PanelId } from '@/store/useWorkshopStore';

export type SheetId = PanelId | 'part';

interface UiState {
  order: SheetId[];
  otOpen: boolean;
  logOpen: boolean;
  focus: (id: SheetId) => void;
  setOtOpen: (v: boolean) => void;
  setLogOpen: (v: boolean) => void;
}

export const useUiStore = create<UiState>((set) => ({
  order: [],
  otOpen: true,
  logOpen: false,
  focus: (id) => set((s) => ({ order: [...s.order.filter((x) => x !== id), id] })),
  setOtOpen: (v) => set({ otOpen: v }),
  setLogOpen: (v) => set({ logOpen: v }),
}));
