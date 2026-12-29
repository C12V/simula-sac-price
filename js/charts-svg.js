(function (global) {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";

  function el(tag, attrs) {
    const node = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      const keys = Object.keys(attrs);
      for (let i = 0; i < keys.length; i += 1) {
        node.setAttribute(keys[i], String(attrs[keys[i]]));
      }
    }
    return node;
  }

  function formatCompactBRL(value) {
    if (value >= 1000000) {
      return "R$ " + (value / 1000000).toFixed(1).replace(".", ",") + "M";
    }
    if (value >= 1000) {
      return "R$ " + (value / 1000).toFixed(0) + "k";
    }
    return "R$ " + Math.round(value);
  }

  function drawLineChart(container, seriesList, maxMonths, yLabelFormat) {
    const width = 640;
    const height = 240;
    const pad = { top: 18, right: 20, bottom: 32, left: 68 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;

    let maxY = 1;
    for (let s = 0; s < seriesList.length; s += 1) {
      const pts = seriesList[s].values;
      for (let i = 0; i < pts.length; i += 1) {
        if (pts[i] > maxY) maxY = pts[i];
      }
    }
    maxY *= 1.08;

    const svg = el("svg", {
      viewBox: "0 0 " + width + " " + height,
      class: "chart-svg",
      role: "img",
    });

    const ticks = 4;
    for (let t = 0; t <= ticks; t += 1) {
      const ratio = t / ticks;
      const y = pad.top + plotH - ratio * plotH;
      svg.appendChild(el("line", {
        x1: pad.left,
        y1: y,
        x2: width - pad.right,
        y2: y,
        class: "chart-grid",
      }));
      const label = el("text", {
        x: pad.left - 8,
        y: y + 4,
        "text-anchor": "end",
        class: "chart-axis-text",
      });
      label.textContent = yLabelFormat(maxY * ratio);
      svg.appendChild(label);
    }

    const totalX = Math.max(2, maxMonths);
    const xTicks = [1, Math.round(totalX / 2), totalX];
    for (let i = 0; i < xTicks.length; i += 1) {
      const m = xTicks[i];
      const x = pad.left + ((m - 1) / (totalX - 1)) * plotW;
      const tx = el("text", {
        x,
        y: height - 10,
        "text-anchor": i === 0 ? "start" : i === xTicks.length - 1 ? "end" : "middle",
        class: "chart-axis-text",
      });
      tx.textContent = "Mês " + m;
      svg.appendChild(tx);
    }

    for (let s = 0; s < seriesList.length; s += 1) {
      const item = seriesList[s];
      const pts = item.values;
      if (pts.length === 0) continue;
      const coords = [];
      for (let i = 0; i < pts.length; i += 1) {
        const x = pad.left + (i / (totalX - 1)) * plotW;
        const y = pad.top + plotH - (pts[i] / maxY) * plotH;
        coords.push(x.toFixed(1) + "," + y.toFixed(1));
      }
      svg.appendChild(el("polyline", {
        fill: "none",
        stroke: item.color,
        "stroke-width": 2.5,
        "stroke-linejoin": "round",
        "stroke-linecap": "round",
        points: coords.join(" "),
      }));
    }

    container.replaceChildren(svg);
  }

  function drawRatioBars(container, sacSummary, priceSummary) {
    const width = 640;
    const height = 160;
    const barH = 34;
    const leftPad = 70;
    const rightPad = 20;
    const usableW = width - leftPad - rightPad;

    const svg = el("svg", {
      viewBox: "0 0 " + width + " " + height,
      class: "chart-svg",
      role: "img",
    });

    const items = [
      { label: "SAC", amort: sacSummary.totalAmortization, interest: sacSummary.totalInterest, y: 28 },
      { label: "Price", amort: priceSummary.totalAmortization, interest: priceSummary.totalInterest, y: 94 },
    ];

    const maxTotal = Math.max(
      1,
      sacSummary.totalAmortization + sacSummary.totalInterest,
      priceSummary.totalAmortization + priceSummary.totalInterest
    );

    for (let i = 0; i < items.length; i += 1) {
      const it = items[i];
      const total = it.amort + it.interest;
      const amortW = (it.amort / maxTotal) * usableW;
      const intW = (it.interest / maxTotal) * usableW;

      const name = el("text", {
        x: leftPad - 12,
        y: it.y + 22,
        "text-anchor": "end",
        class: "chart-bar-label",
      });
      name.textContent = it.label;
      svg.appendChild(name);

      svg.appendChild(el("rect", {
        x: leftPad,
        y: it.y,
        width: amortW,
        height: barH,
        rx: 0,
        fill: "#115e59",
      }));
      svg.appendChild(el("rect", {
        x: leftPad + amortW,
        y: it.y,
        width: intW,
        height: barH,
        rx: 0,
        fill: "#9a6700",
      }));

      const pctAmort = total > 0 ? Math.round((it.amort / total) * 100) : 0;
      const pctInt = 100 - pctAmort;
      const caption = el("text", {
        x: leftPad,
        y: it.y + barH + 16,
        class: "chart-axis-text",
      });
      caption.textContent = "Principal: " + pctAmort + "%  |  Juros: " + pctInt + "%";
      svg.appendChild(caption);
    }

    container.replaceChildren(svg);
  }

  function renderAll(containers, result) {
    const maxMonths = Math.max(result.sac.rows.length, result.price.rows.length, 2);

    drawLineChart(
      containers.installment,
      [
        { color: "#115e59", values: result.sac.rows.map((r) => r.installment) },
        { color: "#1e3a8a", values: result.price.rows.map((r) => r.installment) },
      ],
      maxMonths,
      formatCompactBRL
    );

    drawLineChart(
      containers.balance,
      [
        { color: "#115e59", values: result.sac.rows.map((r) => r.closingBalance) },
        { color: "#1e3a8a", values: result.price.rows.map((r) => r.closingBalance) },
      ],
      maxMonths,
      formatCompactBRL
    );

    drawRatioBars(containers.ratio, result.sac.summary, result.price.summary);
  }

  global.ChartsSVG = {
    renderAll,
  };
})(window);
