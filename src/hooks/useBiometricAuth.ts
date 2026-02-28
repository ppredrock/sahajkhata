/**
 * Sahaj Khata - useBiometricAuth Hook
 *
 * Provides biometric authentication state and actions.
 * Checks hardware availability on mount and offers an authenticate method.
 */

import { useState, useEffect, useCallback } from 'react';
import {
  isBiometricAvailable as checkBiometric,
  authenticateWithBiometric,
} from '@/src/services/authService';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface UseBiometricAuthReturn {
  /** Whether biometric hardware is available and enrolled */
  isBiometricAvailable: boolean;
  /** Whether the user has been authenticated in this session */
  isAuthenticated: boolean;
  /** Trigger biometric authentication prompt */
  authenticate: () => Promise<boolean>;
  /** Loading state while checking availability */
  isChecking: boolean;
}

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

export function useBiometricAuth(): UseBiometricAuthReturn {
  const [isBiometricAvailable, setIsBiometricAvailable] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    let mounted = true;

    async function check() {
      try {
        const available = await checkBiometric();
        if (mounted) {
          setIsBiometricAvailable(available);
        }
      } catch {
        if (mounted) {
          setIsBiometricAvailable(false);
        }
      } finally {
        if (mounted) {
          setIsChecking(false);
        }
      }
    }

    check();

    return () => {
      mounted = false;
    };
  }, []);

  const authenticate = useCallback(async (): Promise<boolean> => {
    try {
      const success = await authenticateWithBiometric();
      setIsAuthenticated(success);
      return success;
    } catch {
      setIsAuthenticated(false);
      return false;
    }
  }, []);

  return {
    isBiometricAvailable,
    isAuthenticated,
    authenticate,
    isChecking,
  };
}
