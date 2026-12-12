import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CodeView } from '../components/CodeView';
import { DiffView } from '../components/DiffView';
import { ProjectSheet } from '../components/ProjectSheet';
import { Icon, Sheet, type, useKeyboardVisible, useTabInset } from '../components/ui';
import { diffLines } from '../lib/diff';
import { languageOf } from '../lib/vfs';
import { useApp } from '../state/AppState';

function badgeColor(language: string): string {
  if (language === 'HTML') return '#E39B6A';
  if (language === 'CSS') return '#7EB6FF';
  if (language === 'JS') return '#E7C56A';
  return '#8E97AD';
}

export default function FilesScreen() {
  const { colors, t, activeProject, saveFile, createFile, removeFile } = useApp();
  const insets = useSafeAreaInsets();
  const tabInset = useTabInset();
  const keyboardVisible = useKeyboardVisible();
  const [path, setPath] = useState<string | null>(activeProject.files.find((file) => file.path === 'index.html')?.path ?? activeProject.files[0]?.path ?? null);
  const [buffer, setBuffer] = useState('');
  const [editing, setEditing] = useState(false);
  const [showDiff, setShowDiff] = useState(false);
  const [projectsOpen, setProjectsOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [fileName, setFileName] = useState('');
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const file = activeProject.files.find((item) => item.path === path) ?? null;

  useEffect(() => {
    const next = activeProject.files.find((item) => item.path === 'index.html') ?? activeProject.files[0];
    setPath(next?.path ?? null);
    setBuffer(next?.content ?? '');
    setEditing(false);
    setShowDiff(false);
    setExpanded(false);
  }, [activeProject.id]);

  useEffect(() => {
    if (editing) return;
    const current = activeProject.files.find((item) => item.path === path);
    if (current) setBuffer(current.content);
  }, [activeProject.updatedAt, path, editing, activeProject.files]);

  const checkpoint = activeProject.checkpoints[0];
  const previous = checkpoint?.files.find((item) => item.path === path)?.content;
  const diff = path && checkpoint ? diffLines(previous ?? '', buffer, path) : '';
  const dirty = !!file && buffer !== file.content;

  const openFile = (nextPath: string) => {
    if (path && dirty) saveFile(path, buffer);
    const next = activeProject.files.find((item) => item.path === nextPath);
    setPath(nextPath);
    setBuffer(next?.content ?? '');
    setEditing(false);
    setShowDiff(false);
  };

  const renderBody = (full: boolean) =>
    showDiff ? (
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 8 }} keyboardShouldPersistTaps="handled">
        {!checkpoint ? <Text style={{ color: colors.muted, padding: 8 }}>{t.noCheckpoint}</Text> : null}
        {checkpoint && !diff ? <Text style={{ color: colors.muted, padding: 8 }}>{t.noChanges}</Text> : null}
        {diff ? <DiffView diff={diff} /> : null}
      </ScrollView>
    ) : (
      <CodeView value={buffer} onChange={setBuffer} editing={editing} selectable={full} />
    );

  const renderActions = (roomy: boolean) => {
    const h = roomy ? 38 : 32;
    return (
      <>
        <Pressable testID={roomy ? 'full-diff' : undefined} onPress={() => setShowDiff((value) => !value)} style={[tiny(colors, showDiff), { minHeight: h }]}>
          <Text style={{ color: showDiff ? colors.accent : colors.muted, fontWeight: '700', fontSize: roomy ? 14 : 12 }}>{showDiff ? t.source : t.diff}</Text>
        </Pressable>
        <Pressable testID={roomy ? 'full-edit' : undefined} onPress={() => setEditing((value) => !value)} style={[tiny(colors, editing), { minHeight: h }]}>
          <Text style={{ color: editing ? colors.accent : colors.muted, fontWeight: '700', fontSize: roomy ? 14 : 12 }}>{editing ? t.viewing : t.edit}</Text>
        </Pressable>
        <Pressable
          testID={roomy ? 'full-save' : 'save-file'}
          onPress={() => {
            if (path) saveFile(path, buffer);
          }}
          style={{ minHeight: h, paddingHorizontal: roomy ? 16 : 12, borderRadius: 14, backgroundColor: dirty ? colors.primary : colors.surfaceContainerHighest, justifyContent: 'center' }}
        >
          <Text style={{ color: dirty ? colors.onPrimary : colors.onSurfaceVariant, fontWeight: '800', fontSize: roomy ? 14 : 12 }}>{dirty ? t.save : t.saved}</Text>
        </Pressable>
        <Pressable accessibilityLabel={t.delete} onPress={() => setConfirmDelete(true)} hitSlop={roomy ? 10 : 6} style={roomy ? { minHeight: h, minWidth: 40, alignItems: 'center', justifyContent: 'center' } : undefined}>
          <Icon name="trash-outline" color={colors.bad} size={roomy ? 22 : 18} />
        </Pressable>
      </>
    );
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: colors.bg, paddingBottom: keyboardVisible ? 8 : tabInset }}>
      <View style={{ paddingTop: insets.top + 10, paddingHorizontal: 16, paddingBottom: 12, gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={[{ color: colors.onSurface }, type.titleLargeEmphasized]}>{t.files}</Text>
          <Pressable testID="new-file" accessibilityLabel={t.newFile} onPress={() => { setFileName(''); setError(''); setCreating(true); }} style={{ minHeight: 34, paddingHorizontal: 12, borderRadius: 14, backgroundColor: colors.primary, justifyContent: 'center' }}>
            <Text style={{ color: '#FFFFFF', fontWeight: '600' }}>+ {t.newFile}</Text>
          </Pressable>
        </View>
        <Pressable
          testID="project-switcher"
          onPress={() => setProjectsOpen(true)}
          style={{ minHeight: 36, borderRadius: 14, backgroundColor: colors.surfaceContainerLow, borderWidth: 0.5, borderColor: colors.outlineVariant, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start' }}
        >
          <Text style={{ color: colors.text, fontWeight: '700' }}>{activeProject.name}</Text>
          <Icon name="chevron-down" color={colors.muted} size={16} />
        </Pressable>
      </View>
      <ScrollView style={{ maxHeight: 180 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ marginHorizontal: 16, padding: 6, borderRadius: 18, backgroundColor: colors.surfaceContainerLow, gap: 2, borderWidth: 0.5, borderColor: colors.outlineVariant }}>
        {activeProject.files
          .slice()
          .sort((a, b) => a.path.localeCompare(b.path))
          .map((item) => {
            const selected = item.path === path;
            const changed = checkpoint ? (checkpoint.files.find((fileItem) => fileItem.path === item.path)?.content ?? '') !== item.content : false;
            const language = languageOf(item.path);
            return (
              <Pressable
                key={item.path}
                testID={`tree-${item.path}`}
                onPress={() => openFile(item.path)}
                style={{ minHeight: 44, borderRadius: 10, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: selected ? colors.glassLens : 'transparent' }}
              >
                <View style={{ minWidth: 36, height: 22, borderRadius: 6, paddingHorizontal: 4, backgroundColor: badgeColor(language), alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ color: '#141824', fontSize: 9, fontWeight: '800' }}>{language}</Text>
                </View>
                <Text style={{ color: selected ? colors.primary : colors.text, flex: 1, fontSize: 16 }}>{item.path}</Text>
                {changed ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.warn }} /> : null}
              </Pressable>
            );
          })}
      </ScrollView>
      <View style={{ flex: 1, marginHorizontal: 16, marginTop: 8, borderRadius: 18, backgroundColor: colors.surfaceContainerLow, overflow: 'hidden', borderWidth: 0.5, borderColor: colors.outlineVariant }}>
        <View style={{ minHeight: 52, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.surfaceContainerHigh }}>
          <Pressable accessibilityLabel={path ?? ''} disabled={!path} onPress={() => setExpanded(true)} style={{ flex: 1, minHeight: 36, justifyContent: 'center' }}>
            <Text style={{ color: colors.text, fontWeight: '700' }} numberOfLines={1}>
              {path ?? '—'}
            </Text>
          </Pressable>
          {renderActions(false)}
        </View>
        {editing && !showDiff ? (
          renderBody(false)
        ) : (
          <Pressable testID="code-card-body" accessibilityLabel={path ?? ''} disabled={!path} onPress={() => setExpanded(true)} style={{ flex: 1 }}>
            {renderBody(false)}
          </Pressable>
        )}
      </View>
      <Modal visible={expanded && !!path} animationType="slide" onRequestClose={() => setExpanded(false)} statusBarTranslucent navigationBarTranslucent>
        <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: colors.bg }}>
          <View style={{ flex: 1, paddingTop: insets.top, paddingBottom: keyboardVisible ? 0 : Math.max(insets.bottom, 8), paddingLeft: insets.left, paddingRight: insets.right }}>
            <View style={{ minHeight: 52, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Text style={[{ color: colors.onSurface, flex: 1, backgroundColor: 'transparent' }, type.titleMediumEmphasized]}>
                {path ?? '—'}
              </Text>
              <Pressable testID="full-done" accessibilityRole="button" onPress={() => setExpanded(false)} hitSlop={10} style={{ minHeight: 44, justifyContent: 'center', paddingLeft: 8 }}>
                <Text style={{ color: colors.primary, fontSize: 17, fontWeight: '600' }}>{t.done}</Text>
              </Pressable>
            </View>
            <View style={{ paddingHorizontal: 16, paddingBottom: 10, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              {renderActions(true)}
            </View>
            <View style={{ flex: 1, backgroundColor: colors.surfaceContainerLow, borderTopWidth: 0.5, borderColor: colors.outlineVariant }}>{renderBody(true)}</View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
      <ProjectSheet visible={projectsOpen} onClose={() => setProjectsOpen(false)} />
      <Sheet visible={creating} title={t.newFile} onClose={() => setCreating(false)}>
        <TextInput
          testID="new-file-name"
          value={fileName}
          onChangeText={setFileName}
          autoCapitalize="none"
          autoCorrect={false}
          placeholder={t.fileName}
          placeholderTextColor={colors.faint}
          style={{ minHeight: 48, borderRadius: 12, borderWidth: 1, borderColor: colors.border, color: colors.text, paddingHorizontal: 12, marginBottom: 8 }}
        />
        {error ? <Text style={{ color: colors.bad, marginBottom: 8 }}>{error}</Text> : null}
        <Pressable
          onPress={() => {
            const result = createFile(fileName);
            if (result === 'exists') {
              setError(t.fileExists);
              return;
            }
            if (result === 'invalid') {
              setError(t.invalidName);
              return;
            }
            setCreating(false);
            setPath(fileName.trim().replace(/^\/+/, ''));
            setEditing(true);
          }}
          style={{ minHeight: 46, borderRadius: 14, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}
        >
          <Text style={{ color: colors.onAccent, fontWeight: '700' }}>{t.create}</Text>
        </Pressable>
      </Sheet>
      <Sheet visible={confirmDelete} title={t.deleteFile} onClose={() => setConfirmDelete(false)}>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Pressable onPress={() => setConfirmDelete(false)} style={{ flex: 1, minHeight: 46, borderRadius: 14, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: colors.text, fontWeight: '700' }}>{t.cancel}</Text>
          </Pressable>
          <Pressable
            onPress={() => {
              if (path) removeFile(path);
              setConfirmDelete(false);
              setExpanded(false);
              const remaining = activeProject.files.filter((item) => item.path !== path);
              setPath(remaining[0]?.path ?? null);
              setBuffer(remaining[0]?.content ?? '');
            }}
            style={{ flex: 1, minHeight: 46, borderRadius: 14, backgroundColor: colors.bad, alignItems: 'center', justifyContent: 'center' }}
          >
            <Text style={{ color: '#fff', fontWeight: '700' }}>{t.delete}</Text>
          </Pressable>
        </View>
      </Sheet>
    </KeyboardAvoidingView>
  );
}

function tiny(colors: { border: string; sunken: string }, active: boolean) {
  return {
    minHeight: 32,
    paddingHorizontal: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: active ? colors.sunken : 'transparent',
    justifyContent: 'center' as const,
  };
}
