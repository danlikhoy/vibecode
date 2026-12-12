export type TokenKind = 'plain' | 'key' | 'str' | 'num' | 'com' | 'tag';

export type Token = {
  text: string;
  kind: TokenKind;
};

const KEYWORDS = new Set([
  'const',
  'let',
  'var',
  'function',
  'return',
  'if',
  'else',
  'for',
  'while',
  'class',
  'import',
  'export',
  'from',
  'new',
  'true',
  'false',
  'null',
  'undefined',
  'async',
  'await',
  'of',
  'in',
  'this',
  'document',
  'window',
  'type',
]);

export function tokenizeLine(line: string): Token[] {
  const trimmed = line.trim();
  if (
    trimmed.startsWith('//') ||
    trimmed.startsWith('/*') ||
    trimmed.startsWith('*') ||
    trimmed.startsWith('<!--') ||
    trimmed.startsWith('-->')
  ) {
    return [{ text: line, kind: 'com' }];
  }

  const tokens: Token[] = [];
  let plain = '';
  const flush = () => {
    if (!plain) return;
    tokens.push({ text: plain, kind: 'plain' });
    plain = '';
  };

  let index = 0;
  while (index < line.length) {
    const ch = line[index];
    if (ch === '"' || ch === "'" || ch === '`') {
      flush();
      let end = index + 1;
      while (end < line.length && line[end] !== ch) {
        if (line[end] === '\\') end += 1;
        end += 1;
      }
      tokens.push({ text: line.slice(index, Math.min(line.length, end + 1)), kind: 'str' });
      index = end + 1;
      continue;
    }
    if (ch === '<') {
      flush();
      let end = index + 1;
      while (end < line.length && /[A-Za-z0-9/!-]/.test(line[end])) end += 1;
      tokens.push({ text: line.slice(index, end), kind: 'tag' });
      index = end;
      continue;
    }
    if (/[A-Za-z_$]/.test(ch)) {
      flush();
      let end = index + 1;
      while (end < line.length && /[\w$-]/.test(line[end])) end += 1;
      const word = line.slice(index, end);
      tokens.push({ text: word, kind: KEYWORDS.has(word) ? 'key' : 'plain' });
      index = end;
      continue;
    }
    if (/[0-9]/.test(ch) && (index === 0 || !/[A-Za-z_]/.test(line[index - 1]))) {
      flush();
      let end = index + 1;
      while (end < line.length && /[0-9a-fA-Fx#.%]/.test(line[end])) end += 1;
      tokens.push({ text: line.slice(index, end), kind: 'num' });
      index = end;
      continue;
    }
    plain += ch;
    index += 1;
  }
  flush();
  return tokens.length > 0 ? tokens : [{ text: line, kind: 'plain' }];
}
