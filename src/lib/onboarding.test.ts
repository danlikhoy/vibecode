import { describe, expect, it } from 'vitest';
import {
  ONBOARDING_STORAGE_KEY,
  finishGuide,
  guideForLaunch,
  hasSeenOnboardingFlag,
  moveGuideStep,
  onboardingSeenRecord,
  replayGuide,
} from './onboarding';

describe('onboarding persistence and steps', () => {
  it('shows the guide only when the versioned flag is missing', () => {
    expect(ONBOARDING_STORAGE_KEY).toBe('vibecode.onboardingSeen.v1');
    expect(hasSeenOnboardingFlag(null)).toBe(false);
    expect(hasSeenOnboardingFlag(undefined)).toBe(false);
    expect(hasSeenOnboardingFlag('')).toBe(false);
    expect(hasSeenOnboardingFlag('0')).toBe(false);
    expect(hasSeenOnboardingFlag(onboardingSeenRecord())).toBe(true);
    expect(guideForLaunch(null)).toEqual({ step: 0, visible: true });
    expect(guideForLaunch('1').visible).toBe(false);
  });

  it('moves between the four steps and clamps the ends', () => {
    expect(moveGuideStep(0, 'next')).toBe(1);
    expect(moveGuideStep(2, 'next')).toBe(3);
    expect(moveGuideStep(3, 'next')).toBe(3);
    expect(moveGuideStep(2, 'back')).toBe(1);
    expect(moveGuideStep(0, 'back')).toBe(0);
  });

  it('marks the guide seen and chooses where to land', () => {
    expect(replayGuide()).toEqual({ step: 0, visible: true });
    expect(finishGuide('skip')).toEqual({ seen: true, destination: 'stay' });
    expect(finishGuide('sandbox')).toEqual({ seen: true, destination: 'agent' });
    expect(finishGuide('settings')).toEqual({ seen: true, destination: 'settings' });
  });
});
