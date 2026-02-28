import { create } from 'zustand';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface SyncState {
  isSyncing: boolean;
  lastSyncTime: number | null;
  pendingCount: number;
  syncError: string | null;

  // Actions
  setIsSyncing: (syncing: boolean) => void;
  setLastSyncTime: (time: number | null) => void;
  setPendingCount: (count: number) => void;
  setSyncError: (error: string | null) => void;
}

// ---------------------------------------------------------------------------
// Store
// ---------------------------------------------------------------------------

export const useSyncStore = create<SyncState>()((set) => ({
  // Defaults
  isSyncing: false,
  lastSyncTime: null,
  pendingCount: 0,
  syncError: null,

  // Actions
  setIsSyncing: (syncing) => set({ isSyncing: syncing }),
  setLastSyncTime: (time) => set({ lastSyncTime: time }),
  setPendingCount: (count) => set({ pendingCount: count }),
  setSyncError: (error) => set({ syncError: error }),
}));
