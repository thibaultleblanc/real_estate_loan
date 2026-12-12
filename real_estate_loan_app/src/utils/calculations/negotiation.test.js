import { describe, expect, it } from "vitest";
import {
  calculateLoanSummary,
  calculateNegotiationGains,
  calculateProjectFinancing,
  getMaxRabais,
  getNegotiationRateBounds,
  simulateNegotiation,
} from "../calculations";
import { DEFAULT_FACTORY_SETTINGS } from "../factorySettings";

const financingInput = {
  valeurBien: 250000,
  apport: 40000,
  isNeuf: false,
  tauxFraisGarantiePercent: 2,
  montantEmprunteSaisi: null,
  settings: DEFAULT_FACTORY_SETTINGS,
};
const current = { rate: 3.69, insurance: 0.35 };
const good = { rate: 3.45, insurance: 0.1 };
const bad = { rate: 4, insurance: 0.45 };

function gains() {
  const { montantEmprunte } = calculateProjectFinancing(financingInput);
  return {
    montantEmprunte,
    result: calculateNegotiationGains({
      financingInput,
      montantEmprunte,
      dureePret: 20,
      current,
      good,
      bad,
    }),
  };
}

describe("tuile négociation", () => {
  it("compare les bonnes et mauvaises conditions aux actuelles", () => {
    const { montantEmprunte, result } = gains();
    const cost = (conditions) =>
      calculateLoanSummary(
        montantEmprunte,
        20,
        conditions.rate,
        conditions.insurance,
        0,
      );

    expect(result.good.total).toBeCloseTo(
      cost(good).totalLoanCost - cost(current).totalLoanCost,
      6,
    );
    expect(result.good.monthly).toBeLessThan(0);
    expect(result.bad.total).toBeGreaterThan(0);
    expect(result.lowerRate.total).toBeLessThan(0);
  });

  it("chiffre un rabais de 5 000 € sur le prix", () => {
    const { result } = gains();

    // Prêt avant : (250 000 + 20 000 − 40 000) / 0,98 → 234 694 €
    // Prêt après : (245 000 + 19 600 − 40 000) / 0,98 → 229 184 €
    expect(result.price.rabais).toBe(5000);
    expect(result.price.pretEnMoins).toBe(5510);
    expect(result.price.notaireEnMoins).toBeCloseTo(400, 6);
    expect(result.price.monthly).toBeLessThan(0);
    // On rembourse 5 510 € de capital en moins, plus les intérêts associés.
    expect(result.price.total).toBeLessThan(-5510);
  });

  it("ne renvoie rien sans emprunt", () => {
    expect(
      calculateNegotiationGains({
        financingInput,
        montantEmprunte: 0,
        dureePret: 20,
        current,
        good,
        bad,
      }),
    ).toBeNull();
  });
});

describe("simulateur de négociation", () => {
  function simulate(negotiated) {
    const { montantEmprunte, tauxGarantie } =
      calculateProjectFinancing(financingInput);
    return simulateNegotiation({
      financingInput,
      montantEmprunte,
      fraisGarantieRatio: tauxGarantie,
      dureePret: 20,
      revenu: 5000,
      current,
      negotiated,
    });
  }

  it("ne change rien quand les curseurs sont sur les conditions du dessus", () => {
    const result = simulate({ ...current, rabais: 0 });

    expect(result.gains.total).toBeCloseTo(0, 6);
    expect(result.after.monthlyTotal).toBeCloseTo(
      result.before.monthlyTotal,
      6,
    );
  });

  it("cumule prix, taux et assurance dans le gain total", () => {
    const result = simulate({ rate: 3.45, insurance: 0.1, rabais: 5000 });
    const priceOnly = simulate({ ...current, rabais: 5000 });

    expect(result.after.prix).toBe(245000);
    expect(result.rabaisPercent).toBeCloseTo(2, 6);
    expect(result.after.montantEmprunte).toBe(234694 - 5510);
    expect(result.gains.price).toBeCloseTo(priceOnly.gains.total, 6);
    expect(result.gains.rate).toBeLessThan(0);
    expect(result.gains.insurance).toBeLessThan(0);
    expect(result.gains.total).toBeCloseTo(
      result.gains.price + result.gains.rate + result.gains.insurance,
      6,
    );
    // Le gain total = ce que l'acheteur rembourse en moins sur 240 mois.
    expect(result.gains.total).toBeCloseTo(
      (result.after.monthlyTotal - result.before.monthlyTotal) * 240,
      4,
    );
  });

  it("borne les curseurs entre bon − 10 % et mauvais + 10 %", () => {
    const bounds = getNegotiationRateBounds({
      good: 3.45,
      current: 3.69,
      bad: 4,
    });
    expect(bounds.min).toBeCloseTo(3.1, 6); // 3,45 × 0,9 = 3,105
    expect(bounds.max).toBeCloseTo(4.4, 6); // 4 × 1,1
    // Un taux actuel au-delà du mauvais taux devient la borne : 5 × 1,1.
    expect(
      getNegotiationRateBounds({ good: 3.45, current: 5, bad: 4 }).max,
    ).toBeCloseTo(5.5, 6);
    expect(getMaxRabais(250000)).toBe(37000);
    expect(getMaxRabais(0)).toBe(0);
  });
});
