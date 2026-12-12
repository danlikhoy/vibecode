import { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DiffView } from '../components/DiffView';
import { ProjectSheet } from '../components/ProjectSheet';
import { AgentMark, glassSurface, Icon, Segmented, Sheet, mono, sans, type, useApplePrefs, useKeyboardVisible, useTabInset } from '../components/ui';
import type { Copy } from '../i18n/copy';
import type { ChatMessage } from '../lib/chat';
import type { ToolCard } from '../lib/tools';
import { useApp } from '../state/AppState';

function toolLabel(name: string, t: Copy): string {
  if (name === 'list_files') return t.toolList;
  if (name === 'read_file') return t.toolRead;
  if (name === 'edit_file') return t.toolEdit;
  if (name === 'write_file') return t.toolWrite;
  if (name === 'delete_file') return t.toolDelete;
  if (name === 'search_code') return t.toolSearch;
  return name;
}

function ToolChip({ card, defaultOpen }: { card: ToolCard; defaultOpen: boolean }) {
  const { colors, t } = useApp();
  const [open, setOpen] = useState(defaultOpen);
  const title = `${toolLabel(card.name, t)}${card.path ? ` ${card.path}` : ''}`;
  return (
    <View style={{ borderRadius: 14, backgroundColor: colors.surfaceContainerLow, overflow: 'hidden', borderWidth: 0.5, borderColor: colors.outlineVariant }}>
      <Pressable
        testID={card.name === 'edit_file' ? 'tool-edit' : undefined}
        onPress={() => setOpen((value) => !value)}
        style={{ minHeight: 40, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 8 }}
      >
        <Icon name={card.ok ? 'document-text-outline' : 'alert-circle'} color={card.ok ? colors.onSurfaceVariant : colors.bad} size={16} />
        <Text style={{ color: colors.text, fontFamily: mono, fontSize: 12, flex: 1 }} numberOfLines={1}>
          {card.path ?? title}
        </Text>
        {card.additions > 0 ? (
          <View style={{ borderRadius: 999, backgroundColor: colors.goodSoft, paddingHorizontal: 7, minHeight: 18, justifyContent: 'center' }}>
            <Text style={{ color: colors.good, fontFamily: mono, fontSize: 11, fontWeight: '600' }}>+{card.additions}</Text>
          </View>
        ) : null}
        {card.deletions > 0 ? (
          <View style={{ borderRadius: 999, backgroundColor: colors.badSoft, paddingHorizontal: 7, minHeight: 18, justifyContent: 'center' }}>
            <Text style={{ color: colors.bad, fontFamily: mono, fontSize: 11, fontWeight: '600' }}>-{card.deletions}</Text>
          </View>
        ) : null}
        <Icon name={open ? 'chevron-up' : 'chevron-down'} color={colors.faint} size={16} />
      </Pressable>
      {open ? (
        <View style={{ backgroundColor: colors.surfaceContainer }}>
          {card.diff ? <DiffView diff={card.diff} /> : <Text style={{ color: colors.muted, fontFamily: mono, fontSize: 12, padding: 10 }}>{card.preview}</Text>}
        </View>
      ) : null}
    </View>
  );
}

function MessageBubble({ message, lastDiffId, onExecute }: { message: ChatMessage; lastDiffId?: string; onExecute: (plan: string) => void }) {
  const { colors, t, restoreCheckpoint } = useApp();
  const mine = message.role === 'user';
  return (
    <View style={{ gap: 8, alignItems: mine ? 'flex-end' : 'stretch' }}>
      <View
        style={{
          maxWidth: mine ? '92%' : '100%',
          backgroundColor: mine ? colors.primaryContainer : colors.surfaceContainerLow,
          borderRadius: mine ? 22 : 20,
          borderBottomRightRadius: mine ? 8 : 20,
          paddingHorizontal: 14,
          paddingVertical: 12,
          gap: 8,
        }}
      >
        {message.pending ? (
          <Text style={{ color: colors.muted }}>{t.thinking}</Text>
        ) : (
          <Text style={{ color: message.error ? colors.error : mine ? colors.onPrimary : colors.onSurface, fontSize: 16, lineHeight: 22, fontFamily: sans }}>{message.content}</Text>
        )}
        {message.attachments?.map((path) => (
          <Text key={path} style={{ color: mine ? 'rgba(255,255,255,0.85)' : colors.primary, fontFamily: mono, fontSize: 12 }}>
            @{path}
          </Text>
        ))}
      </View>
      {message.tools?.map((card) => (
        <ToolChip key={card.id} card={card} defaultOpen={card.id === lastDiffId} />
      ))}
      {message.isPlan && message.content ? (
        <Pressable
          onPress={() => onExecute(message.content)}
          style={{ minHeight: 50, borderRadius: 14, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}
        >
          <Text style={{ color: colors.onPrimary, fontWeight: '800' }}>{t.planExecute}</Text>
        </Pressable>
      ) : null}
      {message.role === 'assistant' && message.checkpointId && !message.pending ? (
        <Pressable onPress={() => restoreCheckpoint(message.checkpointId!)} style={{ minHeight: 36, justifyContent: 'center' }}>
          <Text style={{ color: colors.primary, fontWeight: '600' }}>{t.restore}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export default function AgentScreen() {
  const { colors, t, activeProject, messages, busy, usingDemo, sendMessage, pendingNonce, consumeFix } = useApp();
  const insets = useSafeAreaInsets();
  const tabInset = useTabInset();
  const keyboardVisible = useKeyboardVisible();
  const { reduceTransparency } = useApplePrefs();
  const [mode, setMode] = useState<'agent' | 'plan'>('agent');
  const [text, setText] = useState('');
  const [attachments, setAttachments] = useState<string[]>([]);
  const [projectsOpen, setProjectsOpen] = useState(false);
  const [filesOpen, setFilesOpen] = useState(false);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const { restoreCheckpoint } = useApp();

  useEffect(() => {
    const queued = consumeFix();
    if (!queued) return;
    setMode('agent');
    void sendMessage(queued, 'agent', []);
  }, [pendingNonce, consumeFix, sendMessage]);

  useEffect(() => {
    const handle = setTimeout(() => scrollRef.current?.scrollToEnd({ animated: false }), 40);
    return () => clearTimeout(handle);
  }, [messages.length, busy]);

  useEffect(() => {
    if (!keyboardVisible) return undefined;
    const handle = setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 60);
    return () => clearTimeout(handle);
  }, [keyboardVisible]);

  const lastDiffId = [...messages].reverse().flatMap((message) => message.tools ?? []).find((card) => card.diff)?.id;
  const slashes = [
    { id: 'fix', label: t.slashFix, prompt: t.promptFix, next: 'agent' as const },
    { id: 'style', label: t.slashStyle, prompt: t.promptStyle, next: 'agent' as const },
    { id: 'add', label: t.slashAdd, prompt: t.promptAdd, next: 'agent' as const },
    { id: 'refactor', label: t.slashRefactor, prompt: t.promptRefactor, next: 'agent' as const },
    { id: 'plan', label: t.slashPlan, prompt: t.promptPlan, next: 'plan' as const },
  ];

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior="padding">
      <View style={{ flex: 1, paddingBottom: keyboardVisible ? 8 : tabInset }}>
        <View style={{ paddingTop: insets.top + 8, paddingHorizontal: 16, gap: 12, paddingBottom: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Pressable
              onPress={() => setProjectsOpen(true)}
              style={{ flex: 1, minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.surfaceContainerLow, borderRadius: 14, paddingHorizontal: 8, paddingRight: 14, borderWidth: 0.5, borderColor: colors.outlineVariant }}
            >
              <AgentMark />
              <Text style={[{ color: colors.onSurface, flexShrink: 1 }, type.titleMediumEmphasized]} numberOfLines={1}>
                {activeProject.name}
              </Text>
              <Icon name="chevron-down" color={colors.onSurfaceVariant} size={16} />
            </Pressable>
            <Pressable
              accessibilityLabel={t.undo}
              onPress={() => {
                const latest = activeProject.checkpoints[0];
                if (latest) restoreCheckpoint(latest.id);
              }}
              style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surfaceContainerLow, borderWidth: 0.5, borderColor: colors.outlineVariant, alignItems: 'center', justifyContent: 'center', opacity: activeProject.checkpoints.length ? 1 : 0.4 }}
            >
              <Icon name="arrow-undo" color={colors.text} />
            </Pressable>
          </View>
          <Segmented
            value={mode}
            onChange={setMode}
            options={[
              { value: 'agent', label: t.modeAgent },
              { value: 'plan', label: t.modePlan },
            ]}
          />
          {usingDemo ? (
            <Text style={[type.bodyMedium, { color: colors.primary }]}>{t.demoBanner}</Text>
          ) : null}
        </View>

        <View style={{ flex: 1, overflow: 'hidden' }}>
        <ScrollView
          ref={scrollRef}
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 8, gap: 8 }}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: false })}
        >
          {messages.length === 0 ? (
            <View style={{ paddingTop: 28, gap: 8 }}>
              <Text style={{ color: colors.text, fontSize: 22, fontWeight: '700' }}>{t.emptyChat}</Text>
              <Text style={{ color: colors.muted, fontSize: 15, lineHeight: 21 }}>{t.emptyChatBody}</Text>
            </View>
          ) : (
            messages.map((message) => (
              <MessageBubble
                key={message.id}
                message={message}
                lastDiffId={lastDiffId}
                onExecute={(plan) => {
                  setMode('agent');
                  void sendMessage(`${t.executeLead}\n${plan}`, 'agent', attachments);
                }}
              />
            ))
          )}
        </ScrollView>
        </View>

        <View style={[{ marginHorizontal: 12, marginBottom: 8, padding: 8, gap: 8, borderRadius: 22, shadowColor: '#000000', shadowOpacity: 0.12, shadowRadius: 16, shadowOffset: { width: 0, height: 6 } }, glassSurface(colors, reduceTransparency)]}>
          {attachments.length > 0 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
              {attachments.map((path) => (
                <Pressable
                  key={path}
                  testID={`attached-${path}`}
                  onPress={() => setAttachments((current) => current.filter((item) => item !== path))}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.glassLens, borderRadius: 12, paddingHorizontal: 10, minHeight: 28 }}
                >
                  <Text style={{ color: colors.primary, fontFamily: mono, fontSize: 12 }}>@{path}</Text>
                  <Icon name="close" color={colors.primary} size={14} />
                </Pressable>
              ))}
            </ScrollView>
          ) : null}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingHorizontal: 4, paddingRight: 8 }}>
            {slashes.map((slash) => (
              <Pressable
                key={slash.id}
                testID={`slash-${slash.id}`}
                onPress={() => {
                  setMode(slash.next);
                  setText(slash.prompt);
                }}
                style={{ minHeight: 28, paddingHorizontal: 10, borderRadius: 14, borderWidth: 0.5, borderColor: colors.outlineVariant, backgroundColor: colors.surfaceContainerLow, justifyContent: 'center' }}
              >
                <Text style={{ color: colors.onSurface, fontFamily: mono, fontSize: 12, fontWeight: '500' }}>{slash.label}</Text>
              </Pressable>
            ))}
          </ScrollView>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8, paddingBottom: 8 }}>
            <Pressable
              testID="attach-button"
              accessibilityLabel={t.attach}
              onPress={() => setFilesOpen(true)}
              style={{ width: 36, height: 36, borderRadius: 18, borderWidth: 0.5, borderColor: colors.outlineVariant, alignItems: 'center', justifyContent: 'center' }}
            >
              <Icon name="at" color={colors.text} />
            </Pressable>
            <TextInput
              testID="composer-input"
              value={text}
              onChangeText={setText}
              placeholder={t.placeholder}
              placeholderTextColor={colors.faint}
              multiline
              textAlignVertical="top"
              style={{
                flex: 1,
                minHeight: 84,
                maxHeight: 120,
                borderRadius: 16,
                borderWidth: 0.5,
                borderColor: colors.outlineVariant,
                backgroundColor: colors.surfaceContainerHighest,
                color: colors.onSurface,
                paddingHorizontal: 14,
                paddingTop: 12,
                paddingBottom: 12,
                fontSize: 16,
                lineHeight: 22,
                fontFamily: sans,
              }}
            />
            <Pressable
              testID="send-button"
              accessibilityLabel={t.send}
              disabled={!text.trim() || busy}
              onPress={() => {
                const next = text;
                setText('');
                setAttachments([]);
                void sendMessage(next, mode, attachments);
              }}
              style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', opacity: text.trim() && !busy ? 1 : 0.45 }}
            >
              <Icon name="arrow-up" color="#FFFFFF" />
            </Pressable>
          </View>
        </View>
      </View>
      <ProjectSheet visible={projectsOpen} onClose={() => setProjectsOpen(false)} />
      <Sheet visible={filesOpen} title={t.attach} onClose={() => setFilesOpen(false)}>
        <ScrollView style={{ maxHeight: 360 }}>
          {activeProject.files.map((file) => {
            const selected = attachments.includes(file.path);
            return (
              <Pressable
                key={file.path}
                testID={`file-option-${file.path}`}
                onPress={() => {
                  setAttachments((current) => (current.includes(file.path) ? current.filter((item) => item !== file.path) : [...current, file.path]));
                  setFilesOpen(false);
                }}
                style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 10, borderTopWidth: 1, borderTopColor: colors.border }}
              >
                <Icon name={selected ? 'checkmark-circle' : 'document-text-outline'} color={selected ? colors.accent : colors.muted} />
                <Text style={{ color: colors.text, fontFamily: mono, fontSize: 14 }}>{file.path}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </Sheet>
    </KeyboardAvoidingView>
  );
}
