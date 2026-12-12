import { ScrollView, Text, View } from 'react-native';
import { diffRows } from '../lib/diff';
import { tokenizeLine } from '../lib/highlight';
import { useApp } from '../state/AppState';
import { mono } from './ui';

export function DiffView({ diff }: { diff: string }) {
  const { colors } = useApp();
  const rows = diffRows(diff);
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ minWidth: '100%' }}>
      <View style={{ paddingVertical: 6 }}>
        {rows.map((row, index) => {
          const background =
            row.kind === 'add' ? colors.goodSoft : row.kind === 'del' ? colors.badSoft : 'transparent';
          const prefix = row.kind === 'add' ? '+' : row.kind === 'del' ? '-' : row.kind === 'context' ? ' ' : '';
          const prefixColor = row.kind === 'add' ? colors.good : row.kind === 'del' ? colors.bad : colors.faint;
          const textColor = row.kind === 'hunk' ? colors.accent : row.kind === 'meta' ? colors.faint : colors.text;
          return (
            <View
              key={`${index}-${row.kind}`}
              style={{
                backgroundColor: background,
                flexDirection: 'row',
                paddingRight: 10,
                borderLeftWidth: row.kind === 'add' || row.kind === 'del' ? 2 : 0,
                borderLeftColor: row.kind === 'add' ? colors.good : colors.bad,
              }}
            >
              <Text style={{ width: 28, textAlign: 'right', paddingRight: 8, color: colors.faint, fontFamily: mono, fontSize: 11, lineHeight: 18 }}>{index + 1}</Text>
              {prefix ? (
                <Text style={{ width: 14, color: prefixColor, fontFamily: mono, fontSize: 12, lineHeight: 17 }}>{prefix}</Text>
              ) : null}
              <Text style={{ fontFamily: mono, fontSize: 12, lineHeight: 17, color: textColor }}>
                {row.kind === 'add' || row.kind === 'del' || row.kind === 'context'
                  ? tokenizeLine(row.text).map((token, tokenIndex) => (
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
                                      : textColor,
                        }}
                      >
                        {token.text}
                      </Text>
                    ))
                  : row.text}
              </Text>
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
}
