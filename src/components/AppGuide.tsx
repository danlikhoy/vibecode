import { useRef, useState } from 'react';
import { Pressable, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ONBOARDING_STEP_COUNT, moveGuideStep, type GuideFinish } from '../lib/onboarding';
import { useApp } from '../state/AppState';
import { VibeCodeLogo } from './VibeCodeLogo';
import { Icon, SpringPressable, mono, type } from './ui';

export function AppGuide({ onFinish }: { onFinish: (action: GuideFinish) => void }) {
  const { colors, t } = useApp();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const wide = width >= 600;
  const [step, setStep] = useState(0);
  const dragX = useRef(0);
  const slides = [
    { title: t.guide1Title, body: t.guide1Body, visual: <HeroMark /> },
    { title: t.guide2Title, body: t.guide2Body, visual: <AgentPreview /> },
    { title: t.guide3Title, body: t.guide3Body, visual: <PreviewCard /> },
    { title: t.guide4Title, body: t.guide4Body, visual: <ProviderRow /> },
  ];

  const go = (direction: 'next' | 'back') => {
    setStep((current) => moveGuideStep(current, direction));
  };
  const slide = slides[step];

  const card = (
    <View
      testID="app-guide"
      style={{
        flex: wide ? undefined : 1,
        width: wide ? 520 : '100%',
        maxHeight: wide ? '92%' : undefined,
        height: wide ? 760 : undefined,
        backgroundColor: colors.surface,
        borderRadius: wide ? 28 : 0,
        overflow: 'hidden',
        paddingTop: wide ? 24 : insets.top + 12,
        paddingBottom: wide ? 20 : Math.max(insets.bottom, 16),
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20 }}>
        <Text testID="guide-step" style={[type.bodyMedium, { color: colors.onSurfaceVariant }]}>
          {step + 1} / {ONBOARDING_STEP_COUNT}
        </Text>
        <Pressable testID="guide-skip" onPress={() => onFinish('skip')} style={{ minHeight: 36, paddingHorizontal: 8, justifyContent: 'center' }}>
          <Text style={{ color: colors.primary, fontSize: 17, fontWeight: '400' }}>{t.guideSkip}</Text>
        </Pressable>
      </View>

      <View
        style={{ flex: 1, paddingHorizontal: 24, justifyContent: 'center' }}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderGrant={(event) => {
          dragX.current = event.nativeEvent.pageX;
        }}
        onResponderRelease={(event) => {
          const delta = event.nativeEvent.pageX - dragX.current;
          if (delta <= -48) go('next');
          if (delta >= 48) go('back');
        }}
      >
        <View style={{ gap: 14, alignItems: 'center' }}>
          {slide.visual}
          <Text style={[type.headlineLargeEmphasized, { color: colors.onSurface, textAlign: 'center' }]}>{slide.title}</Text>
          <Text style={[type.bodyLarge, { color: colors.onSurfaceVariant, textAlign: 'center' }]}>{slide.body}</Text>
        </View>
      </View>

      <View style={{ paddingHorizontal: 20, gap: 16 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 }}>
        {slides.map((item, index) => (
            <View
              key={item.title}
              style={{
                width: index === step ? 18 : 7,
                height: 7,
                borderRadius: 999,
                backgroundColor: index === step ? colors.primary : colors.outline,
              }}
            />
          ))}
        </View>
        {step < ONBOARDING_STEP_COUNT - 1 ? (
          <View style={{ gap: 8 }}>
            {step > 0 ? (
              <Pressable testID="guide-back" onPress={() => go('back')} style={{ minHeight: 36, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: colors.primary, fontSize: 17 }}>{t.guideBack}</Text>
              </Pressable>
            ) : (
              <Pressable testID="guide-back" disabled style={{ minHeight: 8 }} />
            )}
            <SpringPressable
              testID="guide-next"
              onPress={() => go('next')}
              style={{ minHeight: 50, borderRadius: 14, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}
            >
              <Text style={{ color: '#FFFFFF', fontSize: 17, fontWeight: '600' }}>{t.guideNext}</Text>
            </SpringPressable>
          </View>
        ) : (
          <View style={{ gap: 8 }}>
            <SpringPressable
              testID="guide-start-sandbox"
              onPress={() => onFinish('sandbox')}
              style={{ minHeight: 50, borderRadius: 14, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}
            >
              <Text style={{ color: '#FFFFFF', fontSize: 17, fontWeight: '600' }}>{t.guideStart}</Text>
            </SpringPressable>
            <SpringPressable
              testID="guide-configure-api"
              onPress={() => onFinish('settings')}
              style={{ minHeight: 50, borderRadius: 14, backgroundColor: colors.glassLens, alignItems: 'center', justifyContent: 'center' }}
            >
              <Text style={{ color: colors.primary, fontSize: 17, fontWeight: '600' }}>{t.guideConfigure}</Text>
            </SpringPressable>
            <Pressable testID="guide-back" onPress={() => go('back')} style={{ minHeight: 36, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: colors.onSurfaceVariant, fontWeight: '700' }}>{t.guideBack}</Text>
            </Pressable>
          </View>
        )}
      </View>
    </View>
  );

  return (
    <View style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: wide ? 'rgba(15,13,19,0.55)' : colors.surface, alignItems: 'center', justifyContent: 'center', zIndex: 30 }}>
      {card}
    </View>
  );
}

function HeroMark() {
  return (
    <View style={{ height: 168, alignItems: 'center', justifyContent: 'center' }}>
      <VibeCodeLogo size={96} />
    </View>
  );
}

function AgentPreview() {
  const { colors, t } = useApp();
  return (
    <View style={{ borderRadius: 18, backgroundColor: colors.surfaceContainerLow, padding: 14, gap: 10, width: '100%', borderWidth: 0.5, borderColor: colors.outlineVariant }}>
      <View style={{ flexDirection: 'row', gap: 2, backgroundColor: colors.surfaceContainer, borderRadius: 9, padding: 2 }}>
        <View style={{ flex: 1, minHeight: 32, borderRadius: 7, backgroundColor: colors.secondaryContainer, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: colors.onSecondaryContainer, fontWeight: '600', fontSize: 13 }}>{t.modeAgent}</Text>
        </View>
        <View style={{ flex: 1, minHeight: 32, borderRadius: 7, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: colors.onSurfaceVariant, fontWeight: '400', fontSize: 13 }}>{t.modePlan}</Text>
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {[t.slashFix, t.slashStyle, t.slashAdd, '@file'].map((chip) => (
          <View key={chip} style={{ borderRadius: 12, borderWidth: 0.5, borderColor: colors.outlineVariant, paddingHorizontal: 10, minHeight: 28, justifyContent: 'center' }}>
            <Text style={{ color: colors.onSurface, fontFamily: mono, fontSize: 12 }}>{chip}</Text>
          </View>
        ))}
      </View>
      <View style={{ borderRadius: 16, overflow: 'hidden' }}>
        <Text style={{ backgroundColor: colors.badSoft, color: colors.bad, fontFamily: mono, fontSize: 12, paddingHorizontal: 8, paddingVertical: 3 }}>-  --accent: #ff6b8a;</Text>
        <Text style={{ backgroundColor: colors.goodSoft, color: colors.good, fontFamily: mono, fontSize: 12, paddingHorizontal: 8, paddingVertical: 3 }}>+  --accent: #4f7cff;</Text>
      </View>
      <Text style={{ color: colors.primary, fontWeight: '600' }}>{t.restore}</Text>
    </View>
  );
}

function PreviewCard() {
  const { colors, t } = useApp();
  return (
    <View style={{ borderRadius: 18, backgroundColor: colors.surfaceContainerLow, padding: 12, gap: 8, width: '100%', borderWidth: 0.5, borderColor: colors.outlineVariant }}>
      <View style={{ borderRadius: 20, backgroundColor: colors.surfaceContainerHigh, padding: 14, gap: 6 }}>
        <Text style={{ color: colors.onSurfaceVariant, fontSize: 11, letterSpacing: 1 }}>TODAY</Text>
        <Text style={[type.titleLargeEmphasized, { color: colors.onSurface }]}>Neon Habits</Text>
        <View style={{ height: 10, width: '70%', borderRadius: 999, backgroundColor: colors.surfaceContainerHighest }} />
      </View>
      <View style={{ minHeight: 36, borderRadius: 999, backgroundColor: colors.surfaceContainerHigh, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, gap: 8 }}>
        <Icon name="terminal-outline" color={colors.tertiary} size={16} />
        <Text style={{ color: colors.onSurfaceVariant, flex: 1, fontSize: 12 }}>{t.console}</Text>
      </View>
      <View style={{ alignSelf: 'flex-start', minHeight: 36, borderRadius: 14, backgroundColor: colors.primary, paddingHorizontal: 14, justifyContent: 'center' }}>
        <Text style={{ color: '#FFFFFF', fontWeight: '600' }}>{t.fixWithAgent}</Text>
      </View>
    </View>
  );
}

function ProviderRow() {
  const { colors } = useApp();
  const names = ['DeepSeek', 'OpenRouter', 'Gemini', 'Groq', 'Алиса'];
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {names.map((name, index) => (
        <View key={name} style={{ minHeight: 32, paddingHorizontal: 12, borderRadius: 14, backgroundColor: index === names.length - 1 ? colors.primary : colors.surfaceContainerLow, borderWidth: index === names.length - 1 ? 0 : 0.5, borderColor: colors.outlineVariant, justifyContent: 'center' }}>
          <Text style={{ color: index === names.length - 1 ? '#FFFFFF' : colors.onSurface, fontWeight: '600' }}>{name}</Text>
        </View>
      ))}
    </View>
  );
}
