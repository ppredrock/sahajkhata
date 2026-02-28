import { create } from 'zustand';
import { getToday } from '@/src/utils/date';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface GallaState {
  selectedDate: string; // YYYY-MM-DD, defaults to today
  filterCategory: string | null; // null = all
  isAddingEntry: boolean;

  // Actions
  setSelectedDate: (date: string) => void;
  setFilterCategory: (category: string | null) => void;
  setIsAddingEntry: (adding: boolean) => void;
}

// ---------------------------------------------------------------------------
// Store
// ---------------------------------------------------------------------------

export const useGallaStore = create<GallaState>()((set) => ({
  // Defaults
  selectedDate: getToday(),
  filterCategory: null,
  isAddingEntry: false,

  // Actions
  setSelectedDate: (date) => set({ selectedDate: date }),
  setFilterCategory: (category) => set({ filterCategory: category }),
  setIsAddingEntry: (adding) => set({ isAddingEntry: adding }),
}));
