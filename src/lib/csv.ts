type Row = Record<string, string | number | null | undefined>;

export function toCSV(rows: Row[]): string {
  if (rows.length === 0) return "";
  const headers = Object.keys(rows[0]);
  const esc = (v: unknown) => {
    let s = v === null || v === undefined ? "" : String(v);
    // Neutralise spreadsheet formula injection in user-entered text (=, +, -, @, tab, CR).
    if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [headers.join(","), ...rows.map((r) => headers.map((h) => esc(r[h])).join(","))].join("\n");
}

/** Downloads a CSV whose first line states that the content is SAMPLE DATA. */
export function downloadCSV(filename: string, rows: Row[]) {
  const note = "# SAMPLE DATA. Graduate360 prototype. Fictional figures, not actual university or national performance.\n";
  const blob = new Blob([note + toCSV(rows)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
