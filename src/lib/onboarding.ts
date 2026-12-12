export const ONBOARDING_STORAGE_KEY = 'vibecode.onboardingSeen.v1';
export const ONBOARDING_STEP_COUNT = 4;

export type GuideDestination = 'stay' | 'agent' | 'settings';
export type GuideFinish = 'skip' | 'sandbox' | 'settings';

export type GuideState = {
  step: number;
  visible: boolean;
};

export function hasSeenOnboardingFlag(value: string | null | undefined): boolean {
  return value === '1';
}

export function onboardingSeenRecord(): string {
  return '1';
}

export function guideForLaunch(stored: string | null | undefined): GuideState {
  return { step: 0, visible: !hasSeenOnboardingFlag(stored) };
}

export function replayGuide(): GuideState {
  return { step: 0, visible: true };
}

export function moveGuideStep(step: number, direction: 'next' | 'back'): number {
  if (direction === 'back') return Math.max(0, step - 1);
  return Math.min(ONBOARDING_STEP_COUNT - 1, step + 1);
}

export function finishGuide(action: GuideFinish): { seen: true; destination: GuideDestination } {
  if (action === 'settings') return { seen: true, destination: 'settings' };
  if (action === 'sandbox') return { seen: true, destination: 'agent' };
  return { seen: true, destination: 'stay' };
}
