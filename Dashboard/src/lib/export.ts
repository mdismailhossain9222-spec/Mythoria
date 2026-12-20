"use client";

type Row = Record<string, unknown>;

function download(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const cell = (v: unknown) => {
  if (v === null || v === undefined) return "";
  const s = Array.isArray(v) ? v.join("; ") : typeof v === "object" ? JSON.stringify(v) : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function toCSV(rows: Row[]) {
  if (!rows.length) return "";
  const headers = Array.from(rows.reduce<Set<string>>((set, r) => (Object.keys(r).forEach((k) => set.add(k)), set), new Set()));
  return [headers.join(","), ...rows.map((r) => headers.map((h) => cell(r[h])).join(","))].join("\n");
}

const stamp = () => new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-");

export function exportRows(rows: Row[], name: string, format: "csv" | "json") {
  if (format === "csv") download(toCSV(rows), `mythoria-${name}-${stamp()}.csv`, "text/csv;charset=utf-8");
  else download(JSON.stringify(rows, null, 2), `mythoria-${name}-${stamp()}.json`, "application/json");
}
