import { create } from 'zustand';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface ContactState {
  searchQuery: string;
  filterType: 'all' | 'supplier' | 'customer';

  // Actions
  setSearchQuery: (query: string) => void;
  setFilterType: (type: 'all' | 'supplier' | 'customer') => void;
}

// ---------------------------------------------------------------------------
// Store
// ---------------------------------------------------------------------------

export const useContactStore = create<ContactState>()((set) => ({
  // Defaults
  searchQuery: '',
  filterType: 'all',

  // Actions
  setSearchQuery: (query) => set({ searchQuery: query }),
  setFilterType: (type) => set({ filterType: type }),
}));
