(function (global) {
  "use strict";

  function annualToMonthly(annualPercent) {
    const rate = Number(annualPercent) / 100;
    if (rate <= 0) return 0;
    return Math.pow(1 + rate, 1 / 12) - 1;
  }

  function monthlyToAnnual(monthlyPercent) {
    const rate = Number(monthlyPercent) / 100;
    if (rate <= 0) return 0;
    return (Math.pow(1 + rate, 12) - 1) * 100;
  }

  function calcPmt(principal, monthlyRate, months) {
    if (months <= 0 || principal <= 0) return 0;
    if (monthlyRate === 0) return principal / months;
    const factor = Math.pow(1 + monthlyRate, months);
    return principal * ((monthlyRate * factor) / (factor - 1));
  }

  function extraForMonth(extras, month) {
    let total = 0;
    for (let i = 0; i < extras.length; i += 1) {
      const e = extras[i];
      const val = Number(e.amount);
      if (!Number.isFinite(val) || val <= 0) continue;
      if (e.type === "pontual" && Number(e.startMonth) === month) {
        total += val;
      } else if (e.type === "recorrente") {
        const start = Math.max(1, Number(e.startMonth) || 1);
        const step = Math.max(1, Number(e.interval) || 1);
        if (month >= start && (month - start) % step === 0) {
          total += val;
        }
      }
    }
    return total;
  }

  function simulate(config, system, extras, mode) {
    const financed = Math.max(0, Number(config.propertyValue) - Number(config.downPayment));
    const months = Math.max(1, Math.round(Number(config.months)));
    const monthlyRate = config.ratePeriod === "anual"
      ? annualToMonthly(config.rateValue)
      : Math.max(0, Number(config.rateValue) / 100);
    const fee = Math.max(0, Number(config.monthlyFee) || 0);
    const extraList = Array.isArray(extras) ? extras : [];
    const strategy = mode === "parcela" ? "parcela" : "prazo";

    const rows = [];
    let balance = financed;
    let remainingMonths = months;
    let fixedAmort = system === "SAC" ? financed / months : 0;
    let basePmt = system === "PRICE" ? calcPmt(financed, monthlyRate, months) : 0;

    let totalInterest = 0;
    let totalAmort = 0;
    let totalFees = 0;
    let totalExtra = 0;
    let totalPaid = 0;

    const maxGuard = months + 1;
    for (let m = 1; m <= maxGuard && balance > 0.005; m += 1) {
      const interest = balance * monthlyRate;
      let amort;
      if (system === "SAC") {
        amort = fixedAmort;
      } else {
        amort = basePmt - interest;
      }
      if (amort < 0) amort = 0;
      if (amort > balance) amort = balance;

      let extra = extraForMonth(extraList, m);
      if (extra > balance - amort) {
        extra = Math.max(0, balance - amort);
      }

      const nextBalance = Math.max(0, balance - amort - extra);
      const installment = amort + interest + fee;
      const outTotal = installment + extra;

      rows.push({
        month: m,
        openingBalance: balance,
        interest,
        amortization: amort,
        extraAmortization: extra,
        fee,
        installment,
        totalOutflow: outTotal,
        closingBalance: nextBalance,
      });

      totalInterest += interest;
      totalAmort += amort;
      totalExtra += extra;
      totalFees += fee;
      totalPaid += outTotal;

      balance = nextBalance;
      remainingMonths = Math.max(1, remainingMonths - 1);

      // Recalcula o encargo base quando a estrategia reduz a prestacao em vez do prazo.
      if (extra > 0 && strategy === "parcela" && balance > 0.005) {
        if (system === "SAC") {
          fixedAmort = balance / remainingMonths;
        } else {
          basePmt = calcPmt(balance, monthlyRate, remainingMonths);
        }
      }
    }

    return {
      system,
      strategy,
      financed,
      monthlyRate,
      rows,
      summary: {
        months: rows.length,
        firstInstallment: rows.length > 0 ? rows[0].installment : 0,
        lastInstallment: rows.length > 0 ? rows[rows.length - 1].installment : 0,
        totalInterest,
        totalAmortization: totalAmort + totalExtra,
        totalExtra,
        totalFees,
        totalPaid,
      },
    };
  }

  function compare(config, extras, mode) {
    const sacBase = simulate(config, "SAC", [], mode);
    const priceBase = simulate(config, "PRICE", [], mode);
    const sac = simulate(config, "SAC", extras, mode);
    const price = simulate(config, "PRICE", extras, mode);

    return {
      sac,
      price,
      savings: {
        sacInterest: Math.max(0, sacBase.summary.totalInterest - sac.summary.totalInterest),
        sacTotal: Math.max(0, sacBase.summary.totalPaid - sac.summary.totalPaid),
        sacMonths: Math.max(0, sacBase.summary.months - sac.summary.months),
        priceInterest: Math.max(0, priceBase.summary.totalInterest - price.summary.totalInterest),
        priceTotal: Math.max(0, priceBase.summary.totalPaid - price.summary.totalPaid),
        priceMonths: Math.max(0, priceBase.summary.months - price.summary.months),
      },
    };
  }

  global.FinanceMath = {
    annualToMonthly,
    monthlyToAnnual,
    calcPmt,
    simulate,
    compare,
  };
})(window);
