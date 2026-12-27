(function (global) {
  "use strict";

  function sanitizeCell(value) {
    const str = String(value == null ? "" : value);
    // Prefixa apostrofo para evitar execucao de formulas em planilhas.
    const needsPrefix = /^[=+\-@\t\r]/.test(str);
    const safe = needsPrefix ? "'" + str : str;
    if (/[";,\n\r]/.test(safe)) {
      return '"' + safe.replace(/"/g, '""') + '"';
    }
    return safe;
  }

  function formatNumber(n) {
    return Number(n).toFixed(2).replace(".", ",");
  }

  function buildCsv(systemLabel, rows) {
    const header = [
      "Sistema",
      "Mes",
      "Saldo Inicial",
      "Juros",
      "Amortizacao",
      "Amortizacao Extra",
      "Seguro/Taxa",
      "Prestacao",
      "Total Desembolsado",
      "Saldo Final",
    ].map(sanitizeCell).join(";");

    const lines = [header];
    for (let i = 0; i < rows.length; i += 1) {
      const r = rows[i];
      const cells = [
        systemLabel,
        r.month,
        formatNumber(r.openingBalance),
        formatNumber(r.interest),
        formatNumber(r.amortization),
        formatNumber(r.extraAmortization),
        formatNumber(r.fee),
        formatNumber(r.installment),
        formatNumber(r.totalOutflow),
        formatNumber(r.closingBalance),
      ].map(sanitizeCell);
      lines.push(cells.join(";"));
    }

    return "\uFEFF" + lines.join("\n");
  }

  function downloadCsv(filename, systemLabel, rows) {
    const content = buildCsv(systemLabel, rows);
    const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  global.CsvExport = {
    sanitizeCell,
    buildCsv,
    downloadCsv,
  };
})(window);
