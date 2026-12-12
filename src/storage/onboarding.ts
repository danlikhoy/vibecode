import AsyncStorage from '@react-native-async-storage/async-storage';
import { ONBOARDING_STORAGE_KEY, hasSeenOnboardingFlag, onboardingSeenRecord } from '../lib/onboarding';

export async function readOnboardingSeen(): Promise<boolean> {
  try {
    const value = await AsyncStorage.getItem(ONBOARDING_STORAGE_KEY);
    return hasSeenOnboardingFlag(value);
  } catch {
    return false;
  }
}

export async function writeOnboardingSeen(): Promise<void> {
  await AsyncStorage.setItem(ONBOARDING_STORAGE_KEY, onboardingSeenRecord());
}
