import { paletteBlock, SEED_BEFORE_ROOT } from './palettes';
import {
  CONTACT_BUG,
  COUNT_DONE_LOOP,
  ENERGY_BROKEN,
  LABEL_LOOP,
  PERCENT_BROKEN,
  TITLES_LOOP,
} from '../lib/patches';
import type { VFile } from '../lib/vfs';

const HABIT_CSS = `* { box-sizing: border-box; }
html, body { margin: 0; min-height: 100%; }
body {
  font-family: "Segoe UI", system-ui, sans-serif;
  background:
    radial-gradient(900px 420px at 90% -10%, color-mix(in srgb, var(--accent) 32%, transparent), transparent 60%),
    var(--bg);
  color: var(--text);
}
.app { min-height: 100vh; padding: 22px 16px 16px; display: flex; flex-direction: column; gap: 16px; }
.top { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.eyebrow {
  margin: 0 0 4px;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--accent-2);
  font-size: 11px;
  font-weight: 700;
}
h1 { margin: 0; font-size: 30px; letter-spacing: -0.04em; }
.sub { margin: 6px 0 0; color: var(--muted); font-size: 13px; }
.ring {
  --p: 0;
  width: 74px;
  height: 74px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  flex: none;
  background: conic-gradient(var(--accent) calc(var(--p) * 1%), var(--track) 0);
  box-shadow: 0 0 28px color-mix(in srgb, var(--accent) 35%, transparent);
}
.ring span {
  width: 54px;
  height: 54px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: var(--bg);
  font-size: 13px;
  font-weight: 800;
}
.list { display: flex; flex-direction: column; gap: 10px; }
.habit {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 12px;
  text-align: left;
  color: inherit;
  font: inherit;
  background: color-mix(in srgb, var(--card) 88%, transparent);
  border: 1px solid var(--line);
  border-radius: 16px;
  padding: 14px;
}
.habit.done { border-color: color-mix(in srgb, var(--good) 50%, var(--line)); }
.mark {
  width: 22px;
  height: 22px;
  border-radius: 7px;
  border: 1.5px solid var(--muted);
  display: grid;
  place-items: center;
  flex: none;
  font-size: 13px;
  color: #07110c;
}
.habit.done .mark { background: var(--good); border-color: var(--good); }
.name { font-size: 16px; font-weight: 650; }
.habit.done .name { color: var(--muted); text-decoration: line-through; }
.composer { margin-top: auto; display: flex; gap: 8px; }
.composer input {
  flex: 1;
  border-radius: 14px;
  border: 1px solid var(--line);
  background: var(--card);
  color: var(--text);
  padding: 14px;
  font: inherit;
  outline: none;
}
.composer button {
  border: 0;
  border-radius: 14px;
  padding: 0 16px;
  background: var(--accent);
  color: white;
  font-weight: 800;
}
`;

const PORTFOLIO_CSS = `* { box-sizing: border-box; }
html, body { margin: 0; min-height: 100%; }
body {
  font-family: Georgia, "Iowan Old Style", "Palatino Linotype", serif;
  background: var(--bg);
  color: var(--text);
}
.wrap { padding: 28px 20px 32px; max-width: 720px; }
.kicker {
  margin: 0;
  font-family: "Segoe UI", system-ui, sans-serif;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  font-size: 11px;
  color: var(--accent-2);
}
h1 { margin: 10px 0 0; font-size: 46px; line-height: 0.95; letter-spacing: -0.04em; font-weight: 500; }
.role { margin: 12px 0 0; color: var(--muted); font-size: 16px; font-family: "Segoe UI", system-ui, sans-serif; }
.grid { margin-top: 28px; display: flex; flex-direction: column; gap: 12px; }
.card {
  background: var(--card);
  border: 1px solid var(--line);
  border-radius: 18px;
  padding: 16px;
}
.meta {
  margin: 0;
  font-family: "Segoe UI", system-ui, sans-serif;
  font-size: 11px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--accent);
}
h3 { margin: 8px 0; font-size: 22px; font-weight: 500; }
.card p:last-child { margin: 0; color: var(--muted); font-family: "Segoe UI", system-ui, sans-serif; font-size: 14px; line-height: 1.45; }
.contact {
  display: inline-flex;
  margin-top: 22px;
  color: var(--text);
  font-family: "Segoe UI", system-ui, sans-serif;
  font-weight: 700;
}
`;

const BLANK_CSS = `* { box-sizing: border-box; }
html, body { margin: 0; min-height: 100%; }
body {
  font-family: "Segoe UI", system-ui, sans-serif;
  background: var(--bg);
  color: var(--text);
  display: grid;
  place-items: center;
}
.stage { width: min(100%, 420px); padding: 28px 20px; }
.mark {
  width: 42px;
  height: 42px;
  border-radius: 14px;
  display: grid;
  place-items: center;
  background: var(--accent);
  color: white;
  font-weight: 800;
}
h1 { margin: 16px 0 8px; font-size: 32px; letter-spacing: -0.04em; }
p { margin: 0; color: var(--muted); line-height: 1.5; }
button {
  margin-top: 18px;
  border: 0;
  border-radius: 14px;
  padding: 12px 16px;
  background: var(--card);
  color: var(--text);
  border: 1px solid var(--line);
  font-weight: 700;
}
.spark { margin-top: 16px; padding: 14px; border-radius: 16px; background: var(--card); border: 1px solid var(--line); }
.spark h2 { margin: 0 0 6px; font-size: 18px; }
`;

function sheet(root: string, rest: string): string {
  return `${root}\n\n${rest}`;
}

export function habitStyles(root = paletteBlock('indigo')): string {
  return sheet(root, HABIT_CSS);
}

export function portfolioStyles(): string {
  return sheet(paletteBlock('paper'), PORTFOLIO_CSS);
}

export function blankStyles(): string {
  return sheet(paletteBlock('ocean'), BLANK_CSS);
}

const HABIT_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Neon Habits</title>
<link rel="stylesheet" href="styles.css" />
</head>
<body>
<main class="app">
  <header class="top">
    <div>
      <p class="eyebrow">Today</p>
      <h1>Neon Habits</h1>
      <p class="sub">Three small wins before noon.</p>
    </div>
    <div class="ring" id="ring"><span id="pct">0%</span></div>
  </header>
  <section class="list" id="list"></section>
  <form class="composer" id="add-form">
    <input id="habit-input" placeholder="Add a habit" maxlength="40" autocomplete="off" />
    <button type="submit">Add</button>
  </form>
</main>
<script src="app.js"></script>
</body>
</html>
`;

const HABIT_JS = `const HABITS = [
  { id: "h1", name: "Morning stretch", done: true },
  { id: "h2", name: "Deep work block", done: false },
  { id: "h3", name: "Read 20 pages", done: false }
];

${COUNT_DONE_LOOP}

${PERCENT_BROKEN}

function render() {
  const list = document.getElementById("list");
  list.innerHTML = "";
  HABITS.forEach((habit) => {
    const row = document.createElement("button");
    row.type = "button";
    row.className = "habit" + (habit.done ? " done" : "");
    row.innerHTML = '<span class="mark">' + (habit.done ? "✓" : "") + '</span><span class="name"></span>';
    row.querySelector(".name").textContent = habit.name;
    row.addEventListener("click", () => {
      habit.done = !habit.done;
      render();
    });
    list.appendChild(row);
  });
  const done = countDone(HABITS);
  const pct = percent(done, HABITS.length);
  document.getElementById("pct").textContent = pct + "%";
  document.getElementById("ring").style.setProperty("--p", String(pct));
}

document.getElementById("add-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const input = document.getElementById("habit-input");
  const name = input.value.trim();
  if (!name) return;
  HABITS.push({ id: "h" + HABITS.length, name: name, done: false });
  input.value = "";
  render();
});

render();
console.log("Neon Habits preview ready");
`;

const PORTFOLIO_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Mira Solis</title>
<link rel="stylesheet" href="styles.css" />
</head>
<body>
<main class="wrap">
  <p class="kicker">Portfolio</p>
  <h1>Mira Solis</h1>
  <p class="role">Interface designer for calm, precise products.</p>
  <section class="grid" id="work">
    <article class="card">
      <p class="meta">2026 · Product</p>
      <h3>Northwind</h3>
      <p>A weather instrument with one job: tell you if you need a coat.</p>
    </article>
    <article class="card">
      <p class="meta">2025 · Brand</p>
      <h3>Lumen Notes</h3>
      <p>Editorial notes app with paper texture and a single accent.</p>
    </article>
    <!-- projects:end -->
  </section>
  <a class="contact" id="contact" href="mailto:mira@example.com">Email Mira</a>
</main>
<script src="app.js"></script>
</body>
</html>
`;

const PORTFOLIO_JS = `const WORK = [
  { title: "Northwind" },
  { title: "Lumen Notes" }
];

${TITLES_LOOP}

const count = document.createElement("p");
count.className = "role";
count.textContent = titles(WORK).length + " selected works";
document.querySelector(".role").insertAdjacentElement("afterend", count);

${CONTACT_BUG}
console.log("Portfolio preview ready");
`;

const BLANK_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Blank Canvas</title>
<link rel="stylesheet" href="styles.css" />
</head>
<body>
<main class="stage" id="stage">
  <div class="mark">V</div>
  <h1>Blank Canvas</h1>
  <p id="msg">A quiet starter. Ask the agent to paint it.</p>
  <button id="ping" type="button">Ping console</button>
  <!-- canvas:end -->
</main>
<script src="app.js"></script>
</body>
</html>
`;

const BLANK_JS = `${LABEL_LOOP}

${ENERGY_BROKEN}

document.getElementById("ping").addEventListener("click", () => {
  const msg = document.getElementById("msg");
  const value = clampEnergy(9);
  msg.textContent = labelFor(["Canvas", "live"]) + " · " + value;
  console.log("canvas click", value);
});

console.log("Blank canvas preview ready");
`;

export function habitFiles(): VFile[] {
  return habitFilesWithCss(habitStyles());
}

export function habitFilesBeforeSeed(): VFile[] {
  return habitFilesWithCss(habitStyles(SEED_BEFORE_ROOT));
}

export function habitFilesWithCss(css: string): VFile[] {
  return [
    { path: 'index.html', content: HABIT_HTML },
    { path: 'styles.css', content: css },
    { path: 'app.js', content: HABIT_JS },
  ];
}

export function portfolioFiles(): VFile[] {
  return [
    { path: 'index.html', content: PORTFOLIO_HTML },
    { path: 'styles.css', content: portfolioStyles() },
    { path: 'app.js', content: PORTFOLIO_JS },
  ];
}

export function blankFiles(): VFile[] {
  return [
    { path: 'index.html', content: BLANK_HTML },
    { path: 'styles.css', content: blankStyles() },
    { path: 'app.js', content: BLANK_JS },
  ];
}

export function cloneBlankFiles(): VFile[] {
  return blankFiles().map((file) => ({ ...file }));
}
