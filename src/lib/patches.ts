export const PERCENT_BROKEN = `// BUG: progress is not clamped
function percent(done, total) {
  const pct = Math.round((done / total) * 100);
  return pct;
}`;

export const PERCENT_FIXED = `// progress stays within 0..100
function percent(done, total) {
  if (!total) return 0;
  return Math.max(0, Math.min(100, Math.round((done / total) * 100)));
}`;

export const COUNT_DONE_LOOP = `function countDone(list) {
  let n = 0;
  for (let i = 0; i < list.length; i++) if (list[i].done) n++;
  return n;
}`;

export const COUNT_DONE_CLEAN = `function countDone(list) {
  return list.filter((item) => item.done).length;
}`;

export const TITLES_LOOP = `function titles(cards) {
  const out = [];
  for (let i = 0; i < cards.length; i++) out.push(cards[i].title);
  return out;
}`;

export const TITLES_CLEAN = `function titles(cards) {
  return cards.map((card) => card.title);
}`;

export const CONTACT_BUG = `// BUG: contact link is cancelled
document.getElementById("contact").addEventListener("click", (event) => {
  event.preventDefault();
});`;

export const CONTACT_FIX = `document.getElementById("contact").addEventListener("click", () => {
  console.log("Contact tapped");
});`;

export const ENERGY_BROKEN = `// BUG: energy can run past the meter
function clampEnergy(level) {
  const value = level * 12;
  return value;
}`;

export const ENERGY_FIXED = `function clampEnergy(level) {
  return Math.max(0, Math.min(100, Math.round(level * 12)));
}`;

export const LABEL_LOOP = `function labelFor(cards) {
  const out = [];
  for (let i = 0; i < cards.length; i++) out.push(cards[i]);
  return out.join(" · ");
}`;

export const LABEL_CLEAN = `function labelFor(cards) {
  return cards.join(" · ");
}`;

export const FIXES: { old: string; next: string; note: string }[] = [
  { old: PERCENT_BROKEN, next: PERCENT_FIXED, note: 'Clamped progress so it stays between 0 and 100.' },
  { old: CONTACT_BUG, next: CONTACT_FIX, note: 'Let the contact link through and log the tap.' },
  { old: ENERGY_BROKEN, next: ENERGY_FIXED, note: 'Clamped the energy meter to 0–100.' },
];

export const REFACTORS: { old: string; next: string; note: string }[] = [
  { old: COUNT_DONE_LOOP, next: COUNT_DONE_CLEAN, note: 'Replaced the done-count loop with filter.' },
  { old: TITLES_LOOP, next: TITLES_CLEAN, note: 'Collected card titles with map.' },
  { old: LABEL_LOOP, next: LABEL_CLEAN, note: 'Joined labels without a manual loop.' },
];
