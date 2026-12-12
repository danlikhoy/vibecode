export type PaletteName = 'indigo' | 'sunset' | 'emerald' | 'ocean' | 'paper';

const ORDER: PaletteName[] = ['indigo', 'sunset', 'emerald', 'ocean', 'paper'];

const VARS: Record<PaletteName, string[]> = {
  indigo: [
    '--bg: #07080f;',
    '--card: #12141f;',
    '--text: #f4f6ff;',
    '--muted: #9aa3c7;',
    '--accent: #4f7cff;',
    '--accent-2: #9eb2ff;',
    '--good: #2dd488;',
    '--track: #23283a;',
    '--line: rgba(255, 255, 255, 0.08);',
  ],
  sunset: [
    '--bg: #140810;',
    '--card: #24121c;',
    '--text: #fff1f6;',
    '--muted: #d2a8bc;',
    '--accent: #ff6b8a;',
    '--accent-2: #ffb3c7;',
    '--good: #ffb020;',
    '--track: #3a2433;',
    '--line: rgba(255, 255, 255, 0.08);',
  ],
  emerald: [
    '--bg: #07140f;',
    '--card: #10211a;',
    '--text: #f3fff8;',
    '--muted: #9ec7b4;',
    '--accent: #2dd488;',
    '--accent-2: #8ef0c0;',
    '--good: #d6ff4a;',
    '--track: #1d3329;',
    '--line: rgba(255, 255, 255, 0.08);',
  ],
  ocean: [
    '--bg: #071018;',
    '--card: #10202c;',
    '--text: #f2f8ff;',
    '--muted: #9bb4c9;',
    '--accent: #3ec7ff;',
    '--accent-2: #9ae2ff;',
    '--good: #2dd488;',
    '--track: #1c3344;',
    '--line: rgba(255, 255, 255, 0.08);',
  ],
  paper: [
    '--bg: #f6f1e8;',
    '--card: #fffdf8;',
    '--text: #1c1915;',
    '--muted: #6f675c;',
    '--accent: #1f4bff;',
    '--accent-2: #8a5a2b;',
    '--good: #1f7a4d;',
    '--track: #e4dccf;',
    '--line: rgba(28, 25, 21, 0.1);',
  ],
};

export function paletteBlock(name: PaletteName): string {
  return `:root {\n${VARS[name].map((line) => `  ${line}`).join('\n')}\n}`;
}

export const SEED_BEFORE_ROOT = `:root {
  --bg: #140810;
  --card: #24121c;
  --text: #f4f6ff;
  --muted: #9aa3c7;
  --accent: #ff6b8a;
  --accent-2: #ffb3c7;
  --good: #2dd488;
  --track: #23283a;
  --line: rgba(255, 255, 255, 0.08);
}`;

export function extractRoot(css: string): string | null {
  const match = css.match(/:root\s*\{[^}]*\}/);
  return match ? match[0] : null;
}

export function choosePalette(prompt: string, current: string): string {
  const text = prompt.toLowerCase();
  let name: PaletteName | null = null;
  if (/emerald|green|зелен/.test(text)) name = 'emerald';
  else if (/ocean|sea|teal|океан/.test(text)) name = 'ocean';
  else if (/paper|cream|light|white|светл/.test(text)) name = 'paper';
  else if (/sunset|pink|coral|закат|роз/.test(text)) name = 'sunset';
  else if (/indigo|electric|индиго|blue|син/.test(text)) name = 'indigo';
  if (name && paletteBlock(name) !== current) return paletteBlock(name);
  const index = ORDER.findIndex((item) => paletteBlock(item) === current);
  const next = ORDER[(index < 0 ? 0 : index + 1) % ORDER.length];
  const block = paletteBlock(next);
  return block === current ? paletteBlock('sunset') : block;
}
