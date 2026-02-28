/**
 * Sahaj Khata - usePrivacyMode Hook
 *
 * Provides privacy-related state and helpers for hiding/showing
 * balance amounts throughout the app.
 */

import { useCallback } from 'react';
import { useSettingsStore } from '@/src/stores/useSettingsStore';
import { formatRupee } from '@/src/utils/currency';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type PrivacyMode = 'normal' | 'hide_balances' | 'totals_only';

interface UsePrivacyModeReturn {
  /** Whether individual balances should be hidden */
  isHidden: boolean;
  /** Current privacy mode */
  privacyMode: PrivacyMode;
  /** Quick toggle between normal and hide_balances */
  toggleHideBalance: () => void;
  /** Set a specific privacy mode */
  setPrivacyMode: (mode: PrivacyMode) => void;
  /** Format an amount respecting the current privacy mode */
  formatAmount: (amount: number) => string;
  /** Format an amount that represents a total (visible in totals_only mode) */
  formatTotalAmount: (amount: number) => string;
  /** The placeholder text shown when amounts are hidden */
  hiddenPlaceholder: string;
}

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

export function usePrivacyMode(): UsePrivacyModeReturn {
  const privacyMode = useSettingsStore((s) => s.privacyMode);
  const setPrivacyModeStore = useSettingsStore((s) => s.setPrivacyMode);

  const isHidden = privacyMode === 'hide_balances' || privacyMode === 'totals_only';

  const toggleHideBalance = useCallback(() => {
    if (privacyMode === 'normal') {
      setPrivacyModeStore('hide_balances');
    } else {
      setPrivacyModeStore('normal');
    }
  }, [privacyMode, setPrivacyModeStore]);

  const setPrivacyMode = useCallback(
    (mode: PrivacyMode) => {
      setPrivacyModeStore(mode);
    },
    [setPrivacyModeStore],
  );

  /**
   * Format an individual amount. Hidden in both hide_balances and totals_only modes.
   */
  const formatAmount = useCallback(
    (amount: number): string => {
      if (privacyMode === 'hide_balances' || privacyMode === 'totals_only') {
        return '₹•••••';
      }
      return formatRupee(amount);
    },
    [privacyMode],
  );

  /**
   * Format a total/summary amount. Visible in totals_only mode, hidden in hide_balances.
   */
  const formatTotalAmount = useCallback(
    (amount: number): string => {
      if (privacyMode === 'hide_balances') {
        return '₹•••••';
      }
      return formatRupee(amount);
    },
    [privacyMode],
  );

  return {
    isHidden,
    privacyMode,
    toggleHideBalance,
    setPrivacyMode,
    formatAmount,
    formatTotalAmount,
    hiddenPlaceholder: '₹•••••',
  };
}
