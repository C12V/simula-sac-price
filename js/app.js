(function () {
  "use strict";

  const brl = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

  const state = {
    extras: [],
    activeTable: "SAC",
    lastResult: null,
  };

  const els = {
    propertyValue: document.getElementById("property-value"),
    downPayment: document.getElementById("down-payment"),
    rateValue: document.getElementById("rate-value"),
    ratePeriod: document.getElementById("rate-period"),
    months: document.getElementById("months"),
    monthlyFee: document.getElementById("monthly-fee"),
    strategy: document.getElementById("strategy"),
    extraType: document.getElementById("extra-type"),
    extraAmount: document.getElementById("extra-amount"),
    extraMonth: document.getElementById("extra-month"),
    extraInterval: document.getElementById("extra-interval"),
    extraIntervalWrap: document.getElementById("extra-interval-wrap"),
    addExtraBtn: document.getElementById("add-extra-btn"),
    extrasList: document.getElementById("extras-list"),
    summaryGrid: document.getElementById("summary-grid"),
    chartInstallment: document.getElementById("chart-installment"),
    chartBalance: document.getElementById("chart-balance"),
    chartRatio: document.getElementById("chart-ratio"),
    tabSac: document.getElementById("tab-sac"),
    tabPrice: document.getElementById("tab-price"),
    exportCsvBtn: document.getElementById("export-csv-btn"),
    tableBody: document.getElementById("schedule-body"),
  };

  function makeCell(title, value, note, variant) {
    const cell = document.createElement("div");
    cell.className = variant === "highlight" ? "ledger-cell ledger-cell-highlight" : "ledger-cell";
    const label = document.createElement("span");
    label.className = variant === "sac" ? "ledger-kicker is-sac" : variant === "price" ? "ledger-kicker is-price" : "ledger-kicker";
    label.textContent = title;
    const main = document.createElement("strong");
    main.className = "ledger-value";
    main.textContent = value;
    cell.appendChild(label);
    cell.appendChild(main);
    if (note) {
      const sub = document.createElement("span");
      sub.className = "ledger-note";
      sub.textContent = note;
      cell.appendChild(sub);
    }
    return cell;
  }

  function renderSummary(result) {
    const s = result.sac.summary;
    const p = result.price.summary;
    const sav = result.savings;

    const cells = [
      makeCell(
        "SAC · 1ª → Última Parcela",
        brl.format(s.firstInstallment),
        "Final: " + brl.format(s.lastInstallment) + " (" + s.months + " meses)",
        "sac"
      ),
      makeCell(
        "Price · Parcela Base",
        brl.format(p.firstInstallment),
        "Final: " + brl.format(p.lastInstallment) + " (" + p.months + " meses)",
        "price"
      ),
      makeCell(
        "Juros Totais (SAC vs. Price)",
        brl.format(s.totalInterest),
        "Price: " + brl.format(p.totalInterest)
      ),
      makeCell(
        "Economia com Extras (SAC)",
        brl.format(sav.sacInterest),
        sav.sacMonths > 0 ? sav.sacMonths + " meses a menos" : "Sem redução de prazo",
        sav.sacInterest > 0 ? "highlight" : ""
      ),
    ];

    els.summaryGrid.replaceChildren(...cells);
  }

  function renderTable(result) {
    const rows = state.activeTable === "SAC" ? result.sac.rows : result.price.rows;
    const fragment = document.createDocumentFragment();
    for (let i = 0; i < rows.length; i += 1) {
      const r = rows[i];
      const tr = document.createElement("tr");
      const values = [
        String(r.month),
        brl.format(r.openingBalance),
        brl.format(r.interest),
        brl.format(r.amortization),
        r.extraAmortization > 0 ? brl.format(r.extraAmortization) : "-",
        brl.format(r.fee),
        brl.format(r.installment),
        brl.format(r.closingBalance),
      ];
      for (let c = 0; c < values.length; c += 1) {
        const td = document.createElement("td");
        td.textContent = values[c];
        tr.appendChild(td);
      }
      fragment.appendChild(tr);
    }
    els.tableBody.replaceChildren(fragment);
  }

  function renderExtras() {
    if (state.extras.length === 0) {
      const empty = document.createElement("p");
      empty.className = "muted-text";
      empty.textContent = "Nenhuma amortização extra adicionada.";
      els.extrasList.replaceChildren(empty);
      return;
    }

    const fragment = document.createDocumentFragment();
    for (let i = 0; i < state.extras.length; i += 1) {
      const item = state.extras[i];
      const row = document.createElement("div");
      row.className = "extra-item";

      const desc = document.createElement("span");
      if (item.type === "pontual") {
        desc.textContent = brl.format(item.amount) + " no mês " + item.startMonth;
      } else {
        desc.textContent =
          brl.format(item.amount) + " a cada " + item.interval + " mês(es) a partir do mês " + item.startMonth;
      }

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn-remove";
      btn.textContent = "Remover";
      btn.addEventListener("click", function () {
        state.extras.splice(i, 1);
        renderExtras();
        recalculate();
      });

      row.appendChild(desc);
      row.appendChild(btn);
      fragment.appendChild(row);
    }
    els.extrasList.replaceChildren(fragment);
  }

  function recalculate() {
    const config = {
      propertyValue: Number(els.propertyValue.value) || 0,
      downPayment: Number(els.downPayment.value) || 0,
      rateValue: Number(els.rateValue.value) || 0,
      ratePeriod: els.ratePeriod.value,
      months: Number(els.months.value) || 1,
      monthlyFee: Number(els.monthlyFee.value) || 0,
    };

    const result = window.FinanceMath.compare(config, state.extras, els.strategy.value);
    state.lastResult = result;
    renderSummary(result);
    window.ChartsSVG.renderAll(
      {
        installment: els.chartInstallment,
        balance: els.chartBalance,
        ratio: els.chartRatio,
      },
      result
    );
    renderTable(result);
  }

  function bindEvents() {
    const inputs = [
      els.propertyValue,
      els.downPayment,
      els.rateValue,
      els.ratePeriod,
      els.months,
      els.monthlyFee,
      els.strategy,
    ];
    for (let i = 0; i < inputs.length; i += 1) {
      inputs[i].addEventListener("input", recalculate);
      inputs[i].addEventListener("change", recalculate);
    }

    els.extraType.addEventListener("change", function () {
      const isRecurrent = els.extraType.value === "recorrente";
      els.extraIntervalWrap.classList.toggle("hidden", !isRecurrent);
    });

    els.addExtraBtn.addEventListener("click", function () {
      const amount = Number(els.extraAmount.value);
      const startMonth = Math.max(1, Math.round(Number(els.extraMonth.value) || 1));
      const interval = Math.max(1, Math.round(Number(els.extraInterval.value) || 1));
      if (!Number.isFinite(amount) || amount <= 0) return;

      state.extras.push({
        type: els.extraType.value,
        amount,
        startMonth,
        interval,
      });
      els.extraAmount.value = "";
      renderExtras();
      recalculate();
    });

    els.tabSac.addEventListener("click", function () {
      state.activeTable = "SAC";
      els.tabSac.classList.add("active");
      els.tabPrice.classList.remove("active");
      if (state.lastResult) renderTable(state.lastResult);
    });

    els.tabPrice.addEventListener("click", function () {
      state.activeTable = "PRICE";
      els.tabPrice.classList.add("active");
      els.tabSac.classList.remove("active");
      if (state.lastResult) renderTable(state.lastResult);
    });

    els.exportCsvBtn.addEventListener("click", function () {
      if (!state.lastResult) return;
      const rows = state.activeTable === "SAC" ? state.lastResult.sac.rows : state.lastResult.price.rows;
      const name = "simulacao-" + state.activeTable.toLowerCase() + ".csv";
      window.CsvExport.downloadCsv(name, state.activeTable, rows);
    });
  }

  bindEvents();
  renderExtras();
  recalculate();
})();
