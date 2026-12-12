import { describe, expect, it } from "vitest";
import {
  calculateLoanSummary,
  calculateNegotiationGains,
  calculateProjectFinancing,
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
