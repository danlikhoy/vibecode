import { useEffect, useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { VibeCodeLogo } from '../components/VibeCodeLogo';
import { Icon, Segmented, mono, type, useKeyboardVisible, useTabInset } from '../components/ui';
import {
  OPENROUTER_MODELS_URL,
  buildAnthropicRequest,
  buildOpenAIRequest,
  extractApiError,
  parseOpenRouterFreeModels,
  presetFor,
  type DeepSeekRoute,
  type ProviderKind,
} from '../lib/providers';
import { useApp } from '../state/AppState';
import type { Settings } from '../storage/persist';
import type { Copy } from '../i18n/copy';

function resolveModel(settings: Settings): string {
  return settings.model.trim() || presetFor(settings.provider, settings.deepseekRoute).model;
}

function hintFor(settings: Settings, t: Copy): string | null {
  if (settings.provider === 'deepseek') {
    if (settings.deepseekRoute === 'direct') return t.hintDeepseekDirect;
    if (settings.deepseekRoute === 'freellmapi') return t.hintFreellm;
    return t.hintOpenference;
  }
  if (settings.provider === 'openrouter') return t.hintOpenrouter;
  if (settings.provider === 'gemini') return t.hintGemini;
  if (settings.provider === 'groq') return t.hintGroq;
  if (settings.provider === 'yandex') return t.hintAlice;
  return null;
}

const PROVIDER_CHIPS: { id: ProviderKind; label: keyof Copy }[] = [
  { id: 'anthropic', label: 'claude' },
  { id: 'openai', label: 'openai' },
  { id: 'deepseek', label: 'deepseek' },
  { id: 'openrouter', label: 'openrouter' },
  { id: 'gemini', label: 'gemini' },
  { id: 'groq', label: 'groq' },
  { id: 'yandex', label: 'alice' },
  { id: 'custom', label: 'custom' },
];

export default function SettingsScreen() {
  const { colors, t, settings, keys, updateSettings, setKey, replayGuide } = useApp();
  const insets = useSafeAreaInsets();
  const tabInset = useTabInset();
  const keyboardVisible = useKeyboardVisible();
  const [draft, setDraft] = useState(keys[settings.provider]);
  const [visible, setVisible] = useState(false);
  const [status, setStatus] = useState<'idle' | 'testing' | 'ok' | 'fail'>('idle');
  const [detail, setDetail] = useState('');
  const [urlOpen, setUrlOpen] = useState(true);
  const [liveModels, setLiveModels] = useState<string[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState('');

  useEffect(() => {
    setDraft(keys[settings.provider]);
    setStatus('idle');
    setDetail('');
    // Reload the stored key only when the provider changes. Tracking `keys` would
    // reset the connection status immediately after a successful save.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.provider]);

  const preset = presetFor(settings.provider, settings.deepseekRoute);
  const models = settings.provider === 'openrouter'
    ? [...new Set([...preset.models, ...liveModels])]
    : preset.models;
  const hint = hintFor(settings, t);
  const showModelId = settings.provider !== 'anthropic';

  const refreshFreeModels = async () => {
    setRefreshing(true);
    setRefreshError('');
    try {
      const response = await fetch(OPENROUTER_MODELS_URL);
      const payload = (await response.json()) as unknown;
      if (!response.ok) throw new Error(extractApiError(JSON.stringify(payload), response.status));
      const ids = parseOpenRouterFreeModels(payload);
      if (ids.length === 0) throw new Error(t.refreshFailed);
      setLiveModels(ids);
    } catch (error) {
      setRefreshError(error instanceof Error ? error.message : t.refreshFailed);
    } finally {
      setRefreshing(false);
    }
  };

  const testConnection = async () => {
    const apiKey = draft.trim();
    if (!apiKey) {
      setStatus('fail');
      setDetail(t.failed);
      return;
    }
    setStatus('testing');
    setDetail('');
    await setKey(settings.provider, apiKey);
    const model = resolveModel(settings);
    const request =
      settings.provider === 'anthropic'
        ? buildAnthropicRequest({
            model,
            apiKey,
            system: 'Reply with ok.',
            messages: [{ role: 'user', content: 'ping' }],
            maxTokens: 16,
            tools: false,
          })
        : buildOpenAIRequest({
            kind: settings.provider,
            model,
            apiKey,
            baseUrl: settings.baseUrl,
            folderId: settings.folderId,
            system: 'Reply with ok.',
            messages: [{ role: 'user', content: 'ping' }],
            maxTokens: 16,
            tools: false,
          });
    try {
      const response = await fetch(request.url, request.init);
      const raw = await response.text();
      if (!response.ok) throw new Error(extractApiError(raw, response.status));
      setStatus('ok');
    } catch (error) {
      setStatus('fail');
      setDetail(error instanceof Error ? error.message : t.failed);
    }
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: colors.bg }}>
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: insets.top + 8, paddingHorizontal: 16, paddingBottom: (keyboardVisible ? 0 : tabInset) + 12, gap: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 4 }}>
        <VibeCodeLogo size={44} />
        <Text style={[{ color: colors.onSurface, flex: 1 }, type.headlineLargeEmphasized]}>VibeCode</Text>
      </View>
      <Text style={[type.bodyLarge, { color: colors.onSurfaceVariant, marginBottom: 8 }]}>{t.settingsLead}</Text>

      <Text style={label(colors)}>{t.provider}</Text>
      <View style={group(colors)}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {PROVIDER_CHIPS.map((chip) => {
          const active = settings.provider === chip.id;
          return (
            <Pressable
              key={chip.id}
              testID={`provider-${chip.id}`}
              onPress={() => updateSettings({ provider: chip.id })}
              style={{
                minHeight: 36,
                paddingHorizontal: 12,
                borderRadius: 14,
                backgroundColor: active ? colors.primary : colors.surfaceContainerHighest,
                justifyContent: 'center',
              }}
            >
              <Text style={{ color: active ? '#FFFFFF' : colors.onSurface, fontWeight: '600', fontSize: 15 }}>{t[chip.label]}</Text>
            </Pressable>
          );
        })}
      </View>

      {settings.provider === 'deepseek' ? (
        <Segmented<DeepSeekRoute>
          value={settings.deepseekRoute}
          onChange={(deepseekRoute) => updateSettings({ deepseekRoute })}
          options={[
            { value: 'openference', label: t.routeOpenference },
            { value: 'freellmapi', label: t.routeFreellm },
            { value: 'direct', label: t.routeDirect },
          ]}
        />
      ) : null}

      {hint ? (
        <Text testID="provider-hint" style={{ color: settings.provider === 'yandex' ? colors.accent : colors.good, fontSize: 13, fontWeight: '700' }}>
          {hint}
        </Text>
      ) : null}

      {settings.provider === 'yandex' ? (
        <>
          <Text style={label(colors)}>{t.folderId}</Text>
          <TextInput
            testID="folder-id-input"
            value={settings.folderId}
            onChangeText={(folderId) => updateSettings({ folderId })}
            autoCapitalize="none"
            autoCorrect={false}
            placeholder="b1g..."
            placeholderTextColor={colors.faint}
            style={field(colors)}
          />
        </>
      ) : null}

      <Text style={label(colors)}>{t.model}</Text>
      {models.length > 0 ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {models.slice(0, 24).map((model) => {
            const active = settings.model === model;
            return (
              <Pressable
                key={model}
                testID={`model-${model}`}
                onPress={() => updateSettings({ model })}
                style={{ minHeight: 32, paddingHorizontal: 10, borderRadius: 14, backgroundColor: active ? colors.primary : colors.surfaceContainerHighest, justifyContent: 'center' }}
              >
                <Text style={{ color: active ? '#FFFFFF' : colors.onSurface, fontFamily: mono, fontSize: 12, fontWeight: '500' }}>{model}</Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      {settings.provider === 'openrouter' ? (
        <Pressable
          testID="refresh-free-models"
          onPress={() => void refreshFreeModels()}
          style={{ minHeight: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceContainerHighest }}
        >
          <Text style={{ color: colors.onSurface, fontWeight: '800' }}>{refreshing ? t.refreshing : t.refreshModels}</Text>
        </Pressable>
      ) : null}
      {refreshError ? <Text style={{ color: colors.bad, fontSize: 12 }}>{refreshError}</Text> : null}

      {showModelId ? (
        <>
          <Text style={label(colors)}>{t.modelId}</Text>
          <TextInput
            testID="model-id-input"
            value={settings.model}
            onChangeText={(model) => updateSettings({ model })}
            autoCapitalize="none"
            autoCorrect={false}
            placeholder={t.modelId}
            placeholderTextColor={colors.faint}
            style={field(colors)}
          />
        </>
      ) : null}

      {settings.provider !== 'anthropic' ? (
        <>
          <Pressable onPress={() => setUrlOpen((open) => !open)} style={{ minHeight: 28, justifyContent: 'center' }}>
            <Text style={label(colors)}>{urlOpen ? '▾' : '▸'} {t.baseUrl}</Text>
          </Pressable>
          {urlOpen ? (
            <>
              <TextInput
                testID="base-url-input"
                value={settings.baseUrl}
                onChangeText={(baseUrl) => updateSettings({ baseUrl })}
                autoCapitalize="none"
                autoCorrect={false}
                placeholder="https://"
                placeholderTextColor={colors.faint}
                style={field(colors)}
              />
              {settings.provider === 'yandex' ? <Text style={{ color: colors.muted, fontSize: 12 }}>{t.aliceAltUrl}</Text> : null}
            </>
          ) : null}
        </>
      ) : null}
      </View>

      <Text style={label(colors)}>{t.apiKey}</Text>
      <View style={group(colors)}>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <TextInput
          testID="api-key-input"
          value={draft}
          onChangeText={(value) => {
            setDraft(value);
            setStatus('idle');
          }}
          onEndEditing={() => void setKey(settings.provider, draft)}
          secureTextEntry={!visible}
          autoCapitalize="none"
          autoCorrect={false}
          placeholder={settings.provider === 'anthropic' ? 'sk-ant-…' : 'sk-…'}
          placeholderTextColor={colors.faint}
          style={[field(colors), { flex: 1 }]}
        />
        <Pressable onPress={() => setVisible((value) => !value)} style={{ minWidth: 64, borderRadius: 12, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: colors.muted, fontWeight: '700' }}>{visible ? t.hide : t.show}</Text>
        </Pressable>
      </View>
      <Text style={{ color: colors.faint, fontSize: 12 }}>{Platform.OS === 'web' ? t.webKeyNote : t.secureNote}</Text>
      <Pressable testID="test-connection" onPress={() => void testConnection()} style={{ minHeight: 50, borderRadius: 14, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: '#FFFFFF', fontWeight: '600', fontSize: 17, letterSpacing: -0.3 }}>{status === 'testing' ? t.testing : t.test}</Text>
      </Pressable>
      {status === 'ok' ? <Text style={{ color: colors.good, fontWeight: '800' }}>{t.connected}</Text> : null}
      {status === 'fail' ? <Text style={{ color: colors.error }}>{detail || t.failed}</Text> : null}
      </View>

      <View style={group(colors)}>

      <Row label={t.demoMode} hint={t.demoHint} colors={colors}>
        <Switch
          testID="demo-toggle"
          value={settings.demoMode}
          onValueChange={(demoMode) => updateSettings({ demoMode })}
          trackColor={{ true: colors.good, false: colors.surfaceContainerHighest }}
          thumbColor="#FFFFFF"
        />
      </Row>
      <Row label={t.appearance} hint={settings.theme === 'dark' ? t.dark : t.light} colors={colors}>
        <Switch
          testID="theme-toggle"
          value={settings.theme === 'light'}
          onValueChange={(light) => updateSettings({ theme: light ? 'light' : 'dark' })}
          trackColor={{ true: colors.good, false: colors.surfaceContainerHighest }}
          thumbColor="#FFFFFF"
        />
      </Row>
      <Pressable testID="replay-guide" onPress={replayGuide} style={{ minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.onSurface, fontWeight: '700' }}>{t.guideReplay}</Text>
          <Text style={{ color: colors.onSurfaceVariant, fontSize: 12 }}>{t.guideReplayHint}</Text>
        </View>
        <Icon name="chevron-forward" color={colors.onSurfaceVariant} size={18} />
      </Pressable>
      <Text style={label(colors)}>{t.language}</Text>
      <Segmented
        value={settings.language}
        onChange={(language) => updateSettings({ language })}
        options={[
          { value: 'ru', label: t.russian },
          { value: 'en', label: t.english },
        ]}
      />
      </View>

      <View style={[group(colors), { paddingVertical: 2 }]}>
        <Pressable
          testID="boosty-support"
          accessibilityRole="link"
          accessibilityLabel={t.boostyTitle}
          accessibilityHint={t.boostyHint}
          onPress={() => {
            void Linking.openURL('https://boosty.to/danlikhoy').catch(() => {});
          }}
          style={({ pressed }) => ({ minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 12, opacity: pressed ? 0.6 : 1 })}
        >
          <View style={{ width: 30, height: 30, borderRadius: 8, backgroundColor: colors.glassLens, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="heart" color={colors.primary} size={17} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.onSurface, fontWeight: '700' }}>{t.boostyTitle}</Text>
            <Text style={{ color: colors.onSurfaceVariant, fontSize: 12 }}>{t.boostyHint}</Text>
          </View>
          <Icon name="open-outline" color={colors.onSurfaceVariant} size={16} />
        </Pressable>
      </View>
    </ScrollView>
    </KeyboardAvoidingView>
  );
}

function label(colors: { muted: string }) {
  return { color: colors.muted, fontSize: 13, fontWeight: '400' as const, letterSpacing: 0.3, textTransform: 'uppercase' as const, marginLeft: 16, marginBottom: 6, marginTop: 10 };
}

function group(colors: { surfaceContainerLow: string }) {
  return { backgroundColor: colors.surfaceContainerLow, borderRadius: 18, padding: 14, gap: 10, marginBottom: 8 };
}

function field(colors: { surfaceContainerHighest: string; onSurface: string; outlineVariant: string }) {
  return {
    minHeight: 44,
    borderRadius: 10,
    borderWidth: 0.5,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerHighest,
    color: colors.onSurface,
    paddingHorizontal: 12,
    fontSize: 16,
  };
}

function Row({
  label: title,
  hint,
  colors,
  children,
}: {
  label: string;
  hint: string;
  colors: { onSurface: string; onSurfaceVariant: string; outlineVariant: string };
  children: ReactNode;
}) {
  return (
    <View style={{ minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6, borderTopWidth: 0.5, borderTopColor: colors.outlineVariant }}>
      <View style={{ flex: 1 }}>
        <Text style={{ color: colors.onSurface, fontWeight: '700', letterSpacing: -0.1 }}>{title}</Text>
        <Text style={{ color: colors.onSurfaceVariant, fontSize: 12 }}>{hint}</Text>
      </View>
      {children}
    </View>
  );
}
