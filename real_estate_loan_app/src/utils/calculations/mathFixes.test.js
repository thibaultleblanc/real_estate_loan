import { describe, expect, it } from "vitest";
import {
  buildRemainingBalanceSeries,
  buildAmortizationSeries,
  calculateLoanMetrics,
  calculateLoanSummary,
  calculateSalaryMetrics,
  estimateTaxRateFromTaxableIncome,
  parseAmount,
} from "../calculations";
import { calculateAbattementFraisPro, calculateIncomeTax } from "./tax";
import { DEFAULT_FACTORY_SETTINGS } from "../factorySettings";
import { normalizeScenario } from "../scenario/normalizer";

// Cas de référence : 4 000 €/mois, 20 ans, 3,5 %, assurance 0,35 %,
// garantie 2 %, ancien (notaire 8 %), LTV cible 80 %.
const REFERENCE_LOAN = {
  duree: 20,
  tauxAnnuel: 3.5,
  tauxAssuranceAnnuel: 0.35,
  tauxFraisGarantie: 2,
  loanToValue: 80,
  apport: "40000",
  isNeuf: false,
};

function referenceMetrics(loanOverrides = {}) {
  return calculateLoanMetrics({
    netMensuel: 4000,
    loan: { ...REFERENCE_LOAN, ...loanOverrides },
    settings: DEFAULT_FACTORY_SETTINGS,
  });
}

describe("calculateLoanMetrics : frais, apport et LTV", () => {
  it("calcule les frais de notaire sur le prix du bien, pas sur le prêt", () => {
    const metrics = referenceMetrics();

    // Prix = (prêt + apport − garantie) / 1,08
    expect(metrics.montantMax).toBeCloseTo(229837.36, 1);
    expect(metrics.fraisGarantie).toBeCloseTo(4596.75, 1);
    expect(metrics.capaciteAchatNet).toBeCloseTo(245593.16, 1);
    expect(metrics.fraisNotaire).toBeCloseTo(
      metrics.capaciteAchatNet * 0.08,
      6,
    );
    // Le budget couvre exactement prix + notaire + garantie.
    expect(
      metrics.capaciteAchatNet + metrics.fraisNotaire + metrics.fraisGarantie,
    ).toBeCloseTo(metrics.montantMax + 40000, 6);
  });

  it("calcule l'apport attendu pour atteindre la LTV cible", () => {
    const metrics = referenceMetrics();

    // Prix cible = prêt / 0,8 ; apport = prix × 1,08 + garantie − prêt
    expect(metrics.apportAttendu).toBeCloseTo(85039.83, 1);

    // Avec cet apport, la LTV effective tombe sur la cible.
    const withExpectedApport = referenceMetrics({
      apport: String(metrics.apportAttendu),
    });
    expect(withExpectedApport.ltvEffectif).toBe(80);
  });

  it("calcule la LTV effective comme prêt / prix du bien", () => {
    expect(referenceMetrics().ltvEffectif).toBe(94);
    expect(referenceMetrics({ apport: "200000" }).ltvEffectif).toBe(58);
  });

  it("garde une garantie de 1 % à 1 % (plus de x100)", () => {
    const metrics = referenceMetrics({ tauxFraisGarantie: 1 });

    expect(metrics.tauxFraisGarantie).toBe(1);
    expect(metrics.fraisGarantie).toBeCloseTo(metrics.montantMax * 0.01, 6);
  });

  it("utilise la garantie des réglages (ratio) quand le prêt n'en a pas", () => {
    const metrics = referenceMetrics({ tauxFraisGarantie: undefined });

    expect(metrics.tauxFraisGarantie).toBe(2);
  });
});

describe("normalizeScenario : frais de garantie", () => {
  it.each([
    ["1", 1],
    ["0.5", 0.5],
    ["100", 1],
    ["0.02", 2],
  ])("normalise %s en %s %%", (input, expected) => {
    const normalized = normalizeScenario({
      loan: { tauxFraisGarantie: input },
    });

    expect(normalized.loan.tauxFraisGarantie).toBeCloseTo(expected, 6);
  });
});

describe("prêt de l'étape Projet", () => {
  it("rembourse tout le capital sur la durée du prêt", () => {
    const series = buildAmortizationSeries(200000, 20, 3.5, 0.3);
    const totalPrincipal = series.reduce((sum, year) => sum + year.principal, 0);

    expect(series).toHaveLength(20);
    expect(totalPrincipal).toBeCloseTo(200000, 4);
    expect(series.at(-1).balance).toBeCloseTo(0, 4);
  });

  it("fait partir la courbe du capital restant dû du montant emprunté", () => {
    const series = buildAmortizationSeries(200000, 20, 3.5, 0.3);
    const balances = buildRemainingBalanceSeries(200000, series);

    expect(balances).toHaveLength(21);
    expect(balances[0]).toEqual({ year: 0, balance: 200000 });
    expect(balances[1].balance).toBeCloseTo(series[0].balance, 6);
    expect(balances.at(-1).balance).toBeCloseTo(0, 4);
  });

  it("calcule mensualité, coût et taux d'endettement", () => {
    const summary = calculateLoanSummary(200000, 20, 3.5, 0.3, 4000);

    expect(summary.monthlyPayment).toBeCloseTo(1159.92, 2);
    expect(summary.monthlyInsurance).toBeCloseTo(50, 6);
    expect(summary.totalInterest).toBeCloseTo(1159.92 * 240 - 200000, 0);
    expect(summary.debtRatio).toBeCloseTo((1209.92 / 4000) * 100, 2);
  });

  it("ne renvoie pas de taux d'endettement sans revenu", () => {
    expect(calculateLoanSummary(200000, 20, 3.5, 0.3, 0).debtRatio).toBeNull();
  });
});

describe("impôt sur le revenu", () => {
  it("applique l'abattement de 10 % avec plancher et plafond", () => {
    expect(calculateAbattementFraisPro(30000)).toBeCloseTo(3000, 6);
    expect(calculateAbattementFraisPro(3000)).toBe(509);
    expect(calculateAbattementFraisPro(300)).toBe(300);
    expect(calculateAbattementFraisPro(500000)).toBe(14555);
  });

  it("applique le quotient familial", () => {
    const onePart = calculateIncomeTax({ netImposable: 32696.69 });
    const twoParts = calculateIncomeTax({
      netImposable: 32696.69,
      partsFiscales: 2,
    });

    expect(onePart.revenuImposable).toBeCloseTo(29427.02, 2);
    expect(onePart.totalTax).toBeCloseTo(1960.97, 2);
    expect(twoParts.totalTax).toBeCloseTo(684.97, 2);
  });

  it("suggère environ 6 % pour un cadre à 42 000 € brut", () => {
    const metrics = calculateSalaryMetrics(
      { brutAnnuel: "42000", isCadre: true, tauxImpot: "0" },
      DEFAULT_FACTORY_SETTINGS,
    );

    expect(metrics.annuelNet).toBe(31500);
    expect(metrics.baseImposableAnnuelle).toBeCloseTo(32696.69, 2);
    expect(
      estimateTaxRateFromTaxableIncome(
        metrics.baseImposableAnnuelle,
        DEFAULT_FACTORY_SETTINGS,
      ),
    ).toBe(6);
    expect(
      estimateTaxRateFromTaxableIncome(
        metrics.baseImposableAnnuelle,
        DEFAULT_FACTORY_SETTINGS,
        2,
      ),
    ).toBe(2.1);
  });

  it("ne prélève que la CSG/CRDS sur l'intéressement", () => {
    const notPlaced = calculateSalaryMetrics(
      { brutAnnuel: "0", isCadre: true, interessement: "1000" },
      DEFAULT_FACTORY_SETTINGS,
    );
    const placed = calculateSalaryMetrics(
      {
        brutAnnuel: "0",
        isCadre: true,
        interessement: "1000",
        interessementPeePerco: true,
      },
      DEFAULT_FACTORY_SETTINGS,
    );

    expect(notPlaced.avantagesNet).toBeCloseTo(903, 6);
    expect(notPlaced.baseImposableAnnuelle).toBeCloseTo(932, 6);
    expect(placed.avantagesNet).toBeCloseTo(903, 6);
    expect(placed.baseImposableAnnuelle).toBe(0);
  });
});

describe("parseAmount", () => {
  it("lit les nombres saisis à la française", () => {
    expect(parseAmount("1500,50")).toBe(1500.5);
    expect(parseAmount("15 000")).toBe(15000);
    expect(parseAmount("15 000,5")).toBe(15000.5);
    expect(parseAmount("abc")).toBe(0);
    expect(parseAmount(42)).toBe(42);
  });
});

describe("répartition du financement", () => {
  function flowValue(financement, source, use) {
    return (
      financement.flows.find(
        (flow) => flow.source === source && flow.use === use,
      )?.value ?? 0
    );
  }

  it("fait payer les frais par l'apport, puis le bien", () => {
    const metrics = referenceMetrics();
    const { financement } = metrics;

    expect(flowValue(financement, "apport", "notaire")).toBeCloseTo(19647.45, 1);
    expect(flowValue(financement, "apport", "garantie")).toBeCloseTo(4596.75, 1);
    expect(flowValue(financement, "apport", "bien")).toBeCloseTo(15755.8, 1);
    expect(flowValue(financement, "pret", "bien")).toBeCloseTo(229837.36, 1);
    expect(financement.apportCouvreLesFrais).toBe(true);
    expect(financement.fraisFinancesParPret).toBe(0);
  });

  it("signale les frais payés par le prêt quand l'apport est trop petit", () => {
    const { financement } = referenceMetrics({ apport: "10000" });

    expect(financement.apportCouvreLesFrais).toBe(false);
    expect(financement.fraisFinancesParPret).toBeCloseTo(
      financement.fraisTotaux - 10000,
      6,
    );
    expect(flowValue(financement, "apport", "bien")).toBe(0);
  });

  it("équilibre les sources et les usages", () => {
    const { financement } = referenceMetrics({ apport: "0" });
    const totalFlows = financement.flows.reduce((sum, f) => sum + f.value, 0);

    expect(totalFlows).toBeCloseTo(financement.sources.pret, 4);
    expect(financement.fraisFinancesParPret).toBeCloseTo(
      financement.fraisTotaux,
      4,
    );
  });

  it("calcule le coût total de l'opération", () => {
    const metrics = referenceMetrics();

    expect(metrics.coutTotalOperation).toBeCloseTo(
      metrics.montantMax + 40000 + metrics.totalInterets + metrics.totalAssurance,
      4,
    );
    expect(metrics.coutTotalOperation).toBeCloseTo(376000, -1);
  });
});

describe("corrections de la passe « petits bugs »", () => {
  it("garde le taux d'impôt choisi au curseur au lieu de la suggestion", () => {
    const base = { brutAnnuel: "42000", isCadre: true };
    const suggested = calculateSalaryMetrics({ ...base, tauxImpot: "" });
    const manual = calculateSalaryMetrics({ ...base, tauxImpot: "4" });

    expect(suggested.isTauxImpotManuel).toBe(false);
    expect(suggested.tauxImpot).toBe(6);
    expect(manual.isTauxImpotManuel).toBe(true);
    expect(manual.tauxImpot).toBe(4);
    expect(manual.tauxImpotSuggere).toBe(6);
  });

  it("calcule le revenu bancaire en annuel ÷ 12 même avec un 13e mois", () => {
    const settings = { ...DEFAULT_FACTORY_SETTINGS, nbMois: 13 };
    const metrics = calculateSalaryMetrics(
      { brutAnnuel: "39000", isCadre: true },
      settings,
    );

    expect(metrics.mensuelNet).toBeCloseTo((39000 * 0.75) / 13, 6);
    expect(metrics.stableNetMensuel).toBeCloseTo((39000 * 0.75) / 12, 6);
  });

  it("ramène la durée du prêt dans les bornes des réglages", () => {
    const metrics = calculateLoanMetrics({
      netMensuel: 4000,
      loan: { ...REFERENCE_LOAN, duree: 25 },
      settings: { ...DEFAULT_FACTORY_SETTINGS, dureeMaxAnnees: 20 },
    });

    expect(metrics.duree).toBe(20);
    expect(metrics.nbMensualites).toBe(240);
  });
});
