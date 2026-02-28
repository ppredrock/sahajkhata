import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface SettingsState {
  language: 'en' | 'hi';
  privacyMode: 'normal' | 'hide_balances' | 'totals_only';
  biometricEnabled: boolean;
  pinEnabled: boolean;
  calculatorDecoyEnabled: boolean;
  closingReminderTime: string; // HH:mm
  autoBackupEnabled: boolean;
  firebaseSyncEnabled: boolean;
  shopName: string;
  ownerName: string;
  onboardingComplete: boolean;

  // Actions
  setLanguage: (lang: 'en' | 'hi') => void;
  setPrivacyMode: (mode: 'normal' | 'hide_balances' | 'totals_only') => void;
  setBiometricEnabled: (enabled: boolean) => void;
  setPinEnabled: (enabled: boolean) => void;
  setCalculatorDecoyEnabled: (enabled: boolean) => void;
  setClosingReminderTime: (time: string) => void;
  setAutoBackupEnabled: (enabled: boolean) => void;
  setFirebaseSyncEnabled: (enabled: boolean) => void;
  setShopName: (name: string) => void;
  setOwnerName: (name: string) => void;
  setOnboardingComplete: (complete: boolean) => void;
}

// ---------------------------------------------------------------------------
// Store
// ---------------------------------------------------------------------------

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      // Defaults
      language: 'hi',
      privacyMode: 'normal',
      biometricEnabled: false,
      pinEnabled: false,
      calculatorDecoyEnabled: false,
      closingReminderTime: '20:00',
      autoBackupEnabled: false,
      firebaseSyncEnabled: false,
      shopName: '',
      ownerName: '',
      onboardingComplete: false,

      // Actions
      setLanguage: (lang) => set({ language: lang }),
      setPrivacyMode: (mode) => set({ privacyMode: mode }),
      setBiometricEnabled: (enabled) => set({ biometricEnabled: enabled }),
      setPinEnabled: (enabled) => set({ pinEnabled: enabled }),
      setCalculatorDecoyEnabled: (enabled) =>
        set({ calculatorDecoyEnabled: enabled }),
      setClosingReminderTime: (time) => set({ closingReminderTime: time }),
      setAutoBackupEnabled: (enabled) => set({ autoBackupEnabled: enabled }),
      setFirebaseSyncEnabled: (enabled) =>
        set({ firebaseSyncEnabled: enabled }),
      setShopName: (name) => set({ shopName: name }),
      setOwnerName: (name) => set({ ownerName: name }),
      setOnboardingComplete: (complete) =>
        set({ onboardingComplete: complete }),
    }),
    {
      name: 'sahajkhata-settings',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
