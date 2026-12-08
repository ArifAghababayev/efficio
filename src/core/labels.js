/* Team feedback on AI findings ("is this real waste?"), kept in this browser and exported as a JSON file
   for ml/labels/ in the GitHub repo. ml/tune.py reads those files to tune the detection settings. */
const KEY = "efficio.labels.v1";

const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch { return {}; } };
const write = (all) => { try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* storage off: labels live for this visit only */ } };

/* one set of labels per analysed file (same name, period and length) */
export const sourceKey = (src) => [src.name, src.from, src.to, src.rows].join("|");
/* a finding is identified by what it is, not by its F-number (numbers change when settings change) */
export const findingKey = (f) => [f.start, f.end, f.cause].join("|");

export function getLabels(src) { return read()[sourceKey(src)]?.items || {}; }

export function setLabel(src, f, value) {
  const all = read(), k = sourceKey(src);
  const entry = all[k] || { source: { name: src.name, from: src.from, to: src.to, rows: src.rows }, items: {} };
  if (value) entry.items[findingKey(f)] = { id: f.id, start: f.start, end: f.end, cause: f.cause, kwh: f.kwh, ...value, at: new Date().toISOString() };
  else delete entry.items[findingKey(f)];
  all[k] = entry; write(all);
  return entry.items;
}

export function exportLabels(src, params, author) {
  const items = Object.values(getLabels(src));
  const doc = {
    format: "efficio-labels/1",
    source: { name: src.name, from: src.from, to: src.to, rows: src.rows },
    author: author || "",
    exported: new Date().toISOString(),
    settings_when_labelled: params || {},
    labels: items.map(({ id, start, end, cause, kwh, verdict, correct_cause, note }) => ({ id, start, end, cause, kwh, verdict, correct_cause: correct_cause || null, note: note || "" })),
  };
  const safe = (s) => String(s || "").replace(/\.[^.]+$/, "").replace(/[^\w.-]+/g, "_").slice(0, 60);
  const name = `labels_${safe(src.name)}_${safe(author) || "team"}_${new Date().toISOString().slice(0, 10)}.json`;
  const url = URL.createObjectURL(new Blob([JSON.stringify(doc, null, 2)], { type: "application/json" }));
  const a = document.createElement("a"); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return name;
}
