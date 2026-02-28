import { create } from 'zustand';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface AuthState {
  isLocked: boolean;
  isCalculatorMode: boolean;
  lastBackgroundTime: number | null;
  lockTimeoutMs: number; // default 30000 (30 seconds)

  // Actions
  setIsLocked: (locked: boolean) => void;
  setIsCalculatorMode: (calc: boolean) => void;
  setLastBackgroundTime: (time: number | null) => void;
  setLockTimeoutMs: (ms: number) => void;
}

// ---------------------------------------------------------------------------
// Store
// ---------------------------------------------------------------------------

export const useAuthStore = create<AuthState>()((set) => ({
  // Defaults
  isLocked: false,
  isCalculatorMode: false,
  lastBackgroundTime: null,
  lockTimeoutMs: 30_000,

  // Actions
  setIsLocked: (locked) => set({ isLocked: locked }),
  setIsCalculatorMode: (calc) => set({ isCalculatorMode: calc }),
  setLastBackgroundTime: (time) => set({ lastBackgroundTime: time }),
  setLockTimeoutMs: (ms) => set({ lockTimeoutMs: ms }),
}));
