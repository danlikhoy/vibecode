import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LiveFrame } from '../components/LiveFrame';
import { Icon, type, useTabInset } from '../components/ui';
import { fixRequest } from '../i18n/copy';
import { bundlePreview, parseConsolePayload, type ConsolePayload } from '../lib/preview';
import { useApp } from '../state/AppState';

export default function PreviewScreen() {
  const { colors, t, activeProject, settings, queueFix } = useApp();
  const insets = useSafeAreaInsets();
  const tabInset = useTabInset();
  const [desktop, setDesktop] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [open, setOpen] = useState(false);
  const [logs, setLogs] = useState<ConsolePayload[]>([]);
  const html = bundlePreview(activeProject.files, { desktop });
  const errors = logs.filter((entry) => entry.level === 'error');

  useEffect(() => {
    setLogs([]);
  }, [activeProject.id, activeProject.updatedAt, reloadKey, desktop]);

  const fix = (entry: ConsolePayload) => {
    queueFix(fixRequest(settings.language, entry.message, entry.stack));
    router.navigate('/');
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, paddingBottom: tabInset }}>
      <View style={{ paddingTop: insets.top + 10, paddingHorizontal: 16, paddingBottom: 8, gap: 10 }}>
        <Text style={[{ color: colors.onSurface }, type.titleLargeEmphasized]}>{t.preview}</Text>
        <Text style={{ color: colors.muted }} numberOfLines={1}>
          {activeProject.name}
        </Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Pressable
            testID="preview-reload"
            accessibilityLabel={t.reload}
            onPress={() => setReloadKey((value) => value + 1)}
            style={pill(colors)}
          >
            <Icon name="refresh" color={colors.text} size={16} />
            <Text style={{ color: colors.text, fontWeight: '700' }}>{t.reload}</Text>
          </Pressable>
          <Pressable accessibilityLabel={desktop ? t.viewportFit : t.viewportDesktop} onPress={() => setDesktop((value) => !value)} style={pill(colors)}>
            <Icon name="phone-portrait-outline" color={colors.text} size={16} />
            <Text style={{ color: colors.text, fontWeight: '700' }}>{desktop ? t.viewportDesktop : t.viewportFit}</Text>
          </Pressable>
          <Pressable testID="console-toggle" onPress={() => setOpen((value) => !value)} style={pill(colors)}>
            <Icon name="terminal-outline" color={errors.length ? colors.bad : colors.text} size={16} />
            <Text style={{ color: colors.text, fontWeight: '700' }}>{t.console}</Text>
            <View style={{ minWidth: 18, height: 18, borderRadius: 9, backgroundColor: errors.length ? colors.bad : colors.accentSoft, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 }}>
              <Text style={{ color: errors.length ? '#fff' : colors.accent, fontSize: 11, fontWeight: '800' }}>{logs.length}</Text>
            </View>
          </Pressable>
        </View>
      </View>
      <View style={{ flex: 1, minHeight: 0, marginHorizontal: 16, borderRadius: 18, overflow: 'hidden', backgroundColor: colors.surfaceContainerLow, borderWidth: 0.5, borderColor: colors.outlineVariant }}>
        {activeProject.files.some((file) => file.path.endsWith('.html')) ? (
          <LiveFrame
            key={`${activeProject.updatedAt}-${reloadKey}-${desktop ? 'wide' : 'fit'}`}
            html={html}
            onMessage={(raw) => {
              const payload = parseConsolePayload(raw);
              if (!payload) return;
              setLogs((current) => [...current.slice(-40), payload]);
            }}
          />
        ) : (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
            <Text style={{ color: colors.muted, textAlign: 'center' }}>{t.previewEmpty}</Text>
          </View>
        )}
      </View>
      <View style={{ marginHorizontal: 16, marginTop: 8, borderRadius: 18, backgroundColor: colors.surfaceContainerLow, overflow: 'hidden', borderWidth: 0.5, borderColor: colors.outlineVariant }}>
        <Pressable testID="console-bar" onPress={() => setOpen((value) => !value)} style={{ minHeight: 44, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Icon name="terminal-outline" color={errors.length ? colors.bad : colors.warn} size={16} />
          <Text style={{ color: colors.text, fontWeight: '700' }}>{t.console}</Text>
          <Text style={{ color: colors.muted, flex: 1 }} numberOfLines={1}>
            {logs.at(-1)?.message ?? t.consoleEmpty}
          </Text>
          <Icon name={open ? 'chevron-down' : 'chevron-up'} color={colors.faint} size={16} />
        </Pressable>
        {open ? (
          <ScrollView style={{ maxHeight: 180, borderTopWidth: 1, borderTopColor: colors.border }}>
            {logs.length === 0 ? <Text style={{ color: colors.muted, padding: 12 }}>{t.consoleEmpty}</Text> : null}
            {logs.map((entry, index) => (
              <View key={`${entry.message}-${index}`} style={{ paddingHorizontal: 12, paddingVertical: 8, gap: 4 }}>
                <Text style={{ color: entry.level === 'error' ? colors.bad : entry.level === 'warn' ? colors.warn : colors.good, fontFamily: 'monospace', fontSize: 12 }}>
                  {entry.level}: {entry.message}
                </Text>
                {entry.level === 'error' ? (
                  <Pressable onPress={() => fix(entry)} style={{ alignSelf: 'flex-start', backgroundColor: colors.primary, borderRadius: 14, paddingHorizontal: 14, minHeight: 34, justifyContent: 'center' }}>
                    <Text style={{ color: '#FFFFFF', fontWeight: '600' }}>{t.fixWithAgent}</Text>
                  </Pressable>
                ) : null}
              </View>
            ))}
          </ScrollView>
        ) : null}
        {errors.length > 0 && !open ? (
          <Pressable onPress={() => fix(errors[errors.length - 1])} style={{ marginHorizontal: 12, marginBottom: 10, minHeight: 50, borderRadius: 14, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: '#FFFFFF', fontWeight: '600' }}>{t.fixWithAgent}</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

function pill(colors: { surfaceContainerHighest: string }) {
  return {
    minHeight: 40,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: colors.surfaceContainerHighest,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 6,
  };
}
