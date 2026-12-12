export type DiffOp = {
  type: 'context' | 'add' | 'del';
  text: string;
};

const CONTEXT = 2;

export function splitLines(text: string): string[] {
  if (text.length === 0) return [];
  const normalized = text.replace(/\r\n/g, '\n');
  const parts = normalized.split('\n');
  if (normalized.endsWith('\n')) parts.pop();
  return parts;
}

function buildOps(before: string[], after: string[]): DiffOp[] {
  const n = before.length;
  const m = after.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i -= 1) {
    const row = dp[i];
    const next = dp[i + 1];
    for (let j = m - 1; j >= 0; j -= 1) {
      row[j] = before[i] === after[j] ? next[j + 1] + 1 : Math.max(next[j], row[j + 1]);
    }
  }

  const ops: DiffOp[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (before[i] === after[j]) {
      ops.push({ type: 'context', text: before[i] });
      i += 1;
      j += 1;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      ops.push({ type: 'del', text: before[i] });
      i += 1;
    } else {
      ops.push({ type: 'add', text: after[j] });
      j += 1;
    }
  }
  while (i < n) {
    ops.push({ type: 'del', text: before[i] });
    i += 1;
  }
  while (j < m) {
    ops.push({ type: 'add', text: after[j] });
    j += 1;
  }
  return ops;
}

export function diffLines(before: string, after: string, path = 'file'): string {
  if (before.replace(/\r\n/g, '\n') === after.replace(/\r\n/g, '\n')) return '';
  const ops = buildOps(splitLines(before), splitLines(after));
  const keep = ops.map(() => false);
  for (let index = 0; index < ops.length; index += 1) {
    if (ops[index].type === 'context') continue;
    const from = Math.max(0, index - CONTEXT);
    const to = Math.min(ops.length - 1, index + CONTEXT);
    for (let cursor = from; cursor <= to; cursor += 1) keep[cursor] = true;
  }

  const hunks: { ops: DiffOp[]; index: number }[] = [];
  let current: { ops: DiffOp[]; index: number } | null = null;
  for (let index = 0; index < ops.length; index += 1) {
    if (!keep[index]) {
      current = null;
      continue;
    }
    if (!current) {
      current = { ops: [], index };
      hunks.push(current);
    }
    current.ops.push(ops[index]);
  }
  if (hunks.length === 0) return '';

  const lines = [`--- a/${path}`, `+++ b/${path}`];
  for (const hunk of hunks) {
    let oldLine = 1;
    let newLine = 1;
    for (let index = 0; index < hunk.index; index += 1) {
      if (ops[index].type !== 'add') oldLine += 1;
      if (ops[index].type !== 'del') newLine += 1;
    }
    let oldStart = 0;
    let newStart = 0;
    let oldCount = 0;
    let newCount = 0;
    let seenOld = false;
    let seenNew = false;
    for (const op of hunk.ops) {
      if (op.type !== 'add') {
        if (!seenOld) {
          oldStart = oldLine;
          seenOld = true;
        }
        oldCount += 1;
        oldLine += 1;
      }
      if (op.type !== 'del') {
        if (!seenNew) {
          newStart = newLine;
          seenNew = true;
        }
        newCount += 1;
        newLine += 1;
      }
    }
    lines.push(`@@ -${seenOld ? oldStart : 0},${oldCount} +${seenNew ? newStart : 0},${newCount} @@`);
    for (const op of hunk.ops) {
      const prefix = op.type === 'add' ? '+' : op.type === 'del' ? '-' : ' ';
      lines.push(`${prefix}${op.text}`);
    }
  }
  return `${lines.join('\n')}\n`;
}

export function diffStats(diff: string): { additions: number; deletions: number } {
  let additions = 0;
  let deletions = 0;
  for (const line of diff.split('\n')) {
    if (line.startsWith('+') && !line.startsWith('+++')) additions += 1;
    else if (line.startsWith('-') && !line.startsWith('---')) deletions += 1;
  }
  return { additions, deletions };
}

export type DiffRow = {
  kind: 'add' | 'del' | 'meta' | 'hunk' | 'context';
  text: string;
};

export function diffRows(diff: string): DiffRow[] {
  const lines = diff.split('\n');
  if (lines.at(-1) === '') lines.pop();
  return lines.map((line) => {
    if (line.startsWith('@@')) return { kind: 'hunk', text: line };
    if (line.startsWith('+++') || line.startsWith('---')) return { kind: 'meta', text: line };
    if (line.startsWith('+')) return { kind: 'add', text: line.slice(1) };
    if (line.startsWith('-')) return { kind: 'del', text: line.slice(1) };
    return { kind: 'context', text: line.startsWith(' ') ? line.slice(1) : line };
  });
}
