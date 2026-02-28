import { create } from 'zustand';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface UdharState {
  activeTab: 'dena' | 'lena'; // "to give" or "to receive"
  searchQuery: string;
  filterSettled: 'all' | 'settled' | 'unsettled';

  // Actions
  setActiveTab: (tab: 'dena' | 'lena') => void;
  setSearchQuery: (query: string) => void;
  setFilterSettled: (filter: 'all' | 'settled' | 'unsettled') => void;
}

// ---------------------------------------------------------------------------
// Store
// ---------------------------------------------------------------------------

export const useUdharStore = create<UdharState>()((set) => ({
  // Defaults
  activeTab: 'lena',
  searchQuery: '',
  filterSettled: 'unsettled',

  // Actions
  setActiveTab: (tab) => set({ activeTab: tab }),
  setSearchQuery: (query) => set({ searchQuery: query }),
  setFilterSettled: (filter) => set({ filterSettled: filter }),
}));
