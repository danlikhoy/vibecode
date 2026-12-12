import { ScrollView, Text, TextInput, View } from 'react-native';
import { tokenizeLine } from '../lib/highlight';
import { useApp } from '../state/AppState';
import { mono } from './ui';

export function CodeView({
  value,
  onChange,
  editing,
  selectable = false,
}: {
  value: string;
  onChange: (value: string) => void;
  editing: boolean;
  selectable?: boolean;
}) {
  const { colors } = useApp();
  const lines = value.split('\n');
  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
      <ScrollView horizontal keyboardShouldPersistTaps="handled" contentContainerStyle={{ minWidth: '100%' }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
          <View style={{ paddingTop: editing ? 8 : 0, paddingRight: 10, paddingLeft: 12 }}>
            {lines.map((_, index) => (
              <Text key={index} style={{ color: colors.faint, fontFamily: mono, fontSize: 12, lineHeight: 20, textAlign: 'right', minWidth: 22 }}>
                {index + 1}
              </Text>
            ))}
          </View>
          {editing ? (
            <TextInput
              value={value}
              onChangeText={onChange}
              multiline
              scrollEnabled={false}
              autoCapitalize="none"
              autoCorrect={false}
              spellCheck={false}
              style={{
                flex: 1,
                minWidth: 280,
                color: colors.text,
                fontFamily: mono,
                fontSize: 12,
                lineHeight: 20,
                paddingTop: 0,
                paddingBottom: 0,
                textAlignVertical: 'top',
              }}
            />
          ) : (
            <View style={{ paddingRight: 16 }}>
              {lines.map((line, index) => (
                <Text key={index} selectable={selectable} style={{ fontFamily: mono, fontSize: 12, lineHeight: 20 }}>
                  {(line.length > 0 ? tokenizeLine(line) : [{ text: ' ', kind: 'plain' as const }]).map((token, tokenIndex) => (
                    <Text
                      key={tokenIndex}
                      style={{
                        color:
                          token.kind === 'key'
                            ? colors.codeKey
                            : token.kind === 'str'
                              ? colors.codeStr
                              : token.kind === 'num'
                                ? colors.codeNum
                                : token.kind === 'com'
                                  ? colors.codeCom
                                  : token.kind === 'tag'
                                    ? colors.codeTag
                                    : colors.text,
                      }}
                    >
                      {token.text}
                    </Text>
                  ))}
                </Text>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </ScrollView>
  );
}
