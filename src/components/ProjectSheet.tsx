import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { useApp } from '../state/AppState';
import { Icon, Sheet } from './ui';

export function ProjectSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { colors, t, projects, activeProject, setActiveProject, createProject, renameProject, deleteProject } = useApp();
  const [draft, setDraft] = useState('');
  const [renaming, setRenaming] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [error, setError] = useState('');

  return (
    <Sheet visible={visible} title={t.projects} onClose={onClose}>
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
        <TextInput
          value={draft}
          onChangeText={setDraft}
          placeholder={t.projectName}
          placeholderTextColor={colors.faint}
          style={inputStyle(colors)}
        />
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            if (!draft.trim()) return;
            createProject(draft);
            setDraft('');
            onClose();
          }}
          style={{ backgroundColor: colors.accent, borderRadius: 12, paddingHorizontal: 14, justifyContent: 'center' }}
        >
          <Text style={{ color: colors.onAccent, fontWeight: '700' }}>{t.create}</Text>
        </Pressable>
      </View>
      {error ? <Text style={{ color: colors.bad, marginBottom: 8 }}>{error}</Text> : null}
      {projects.map((project) => {
        const active = project.id === activeProject.id;
        return (
          <View key={project.id} style={{ borderTopWidth: 1, borderTopColor: colors.border, paddingVertical: 10, gap: 8 }}>
            {renaming === project.id ? (
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TextInput value={renameValue} onChangeText={setRenameValue} style={[inputStyle(colors), { flex: 1 }]} />
                <Pressable
                  onPress={() => {
                    renameProject(project.id, renameValue);
                    setRenaming(null);
                  }}
                  style={{ justifyContent: 'center' }}
                >
                  <Text style={{ color: colors.accent, fontWeight: '700' }}>{t.done}</Text>
                </Pressable>
              </View>
            ) : (
              <Pressable
                onPress={() => {
                  setActiveProject(project.id);
                  onClose();
                }}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 36 }}
              >
                <Icon name={active ? 'checkmark-circle' : 'ellipse-outline'} color={active ? colors.accent : colors.faint} />
                <Text style={{ color: colors.text, fontSize: 16, fontWeight: '600', flex: 1 }}>{project.name}</Text>
                <Text style={{ color: colors.faint, fontFamily: 'monospace' }}>{project.files.length}</Text>
              </Pressable>
            )}
            <View style={{ flexDirection: 'row', gap: 16, paddingLeft: 28 }}>
              <Pressable
                onPress={() => {
                  setRenaming(project.id);
                  setRenameValue(project.name);
                }}
              >
                <Text style={{ color: colors.muted, fontWeight: '600' }}>{t.rename}</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  const result = deleteProject(project.id);
                  if (result === 'last') setError(t.cannotDeleteLast);
                  else onClose();
                }}
              >
                <Text style={{ color: colors.bad, fontWeight: '600' }}>{t.delete}</Text>
              </Pressable>
            </View>
          </View>
        );
      })}
    </Sheet>
  );
}

function inputStyle(colors: { sunken: string; border: string; text: string }) {
  return {
    flex: 1,
    minHeight: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.sunken,
    color: colors.text,
    paddingHorizontal: 12,
  };
}
