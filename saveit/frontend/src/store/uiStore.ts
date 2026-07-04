import { create } from "zustand";

interface UIState {
  saveMenuPostId: string | null;
  openSaveMenu: (postId: string) => void;
  closeSaveMenu: () => void;
}

export const useUIStore = create<UIState>((set) => ({
  saveMenuPostId: null,
  openSaveMenu: (postId) => set({ saveMenuPostId: postId }),
  closeSaveMenu: () => set({ saveMenuPostId: null }),
}));
