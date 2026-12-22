/** Filas → CSV (RFC 4180) con BOM, así Excel y Google Sheets lo abren con acentos. */
export function aCsv(filas: Record<string, unknown>[], columnas: string[]): string {
  const celda = (v: unknown) => {
    const s = v === null || v === undefined ? "" : String(v);
    // Comillas si hace falta; y un apóstrofo delante de =+-@ para que la planilla no lo ejecute como fórmula.
    const seguro = /^[=+\-@\t\r]/.test(s) && !/^-?\d+(\.\d+)?$/.test(s) ? `'${s}` : s;
    return /[",\n\r]/.test(seguro) ? `"${seguro.replaceAll('"', '""')}"` : seguro;
  };
  return "\uFEFF" + [columnas.join(","), ...filas.map((f) => columnas.map((c) => celda(f[c])).join(","))].join("\r\n") + "\r\n";
}
