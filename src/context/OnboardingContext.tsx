import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const ONBOARDING_KEY = '@kampusbul_onboarding_done_v1';

interface OnboardingContextValue {
  loaded: boolean;
  hasSeenOnboarding: boolean;
  completeOnboarding: () => Promise<void>;
  replayOnboarding: () => void;
}

const OnboardingContext = createContext<OnboardingContextValue | undefined>(undefined);

export function OnboardingProvider({ children }: { children: React.ReactNode }) {
  const [loaded, setLoaded] = useState(false);
  const [hasSeenOnboarding, setHasSeenOnboarding] = useState(false);

  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem(ONBOARDING_KEY)
      .then((value) => {
        if (mounted) {
          setHasSeenOnboarding(value === 'true');
          setLoaded(true);
        }
      })
      .catch(() => {
        if (mounted) {
          setHasSeenOnboarding(false);
          setLoaded(true);
        }
      });

    return () => {
      mounted = false;
    };
  }, []);

  const completeOnboarding = useCallback(async () => {
    setHasSeenOnboarding(true);
    try {
      await AsyncStorage.setItem(ONBOARDING_KEY, 'true');
    } catch {
      // Ignore storage persistence errors
    }
  }, []);

  const replayOnboarding = useCallback(() => {
    setHasSeenOnboarding(false);
  }, []);

  const value = useMemo<OnboardingContextValue>(
    () => ({
      loaded,
      hasSeenOnboarding,
      completeOnboarding,
      replayOnboarding,
    }),
    [loaded, hasSeenOnboarding, completeOnboarding, replayOnboarding]
  );

  return <OnboardingContext.Provider value={value}>{children}</OnboardingContext.Provider>;
}

export function useOnboarding(): OnboardingContextValue {
  const ctx = useContext(OnboardingContext);
  if (!ctx) {
    throw new Error('useOnboarding must be used inside OnboardingProvider');
  }
  return ctx;
}
