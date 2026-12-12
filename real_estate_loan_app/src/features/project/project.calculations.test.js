import { describe, expect, it } from "vitest";
import {
  calculateLoanSummary,
  calculateProjectCapacity,
  calculateProjectFinancing,
  calculateProjectMetrics,
  resolveProjectInputs,
} from "../../utils/calculations";
import { getMarketLoanRates } from "../../constants/marketRates";
import { DEFAULT_FACTORY_SETTINGS } from "../../utils/factorySettings";
import { createDefaultScenario } from "../../utils/scenario/model";

describe("calculateProjectMetrics", () => {
  it("calcule le prix au m² standard sans parking", () => {
    const metrics = calculateProjectMetrics({
      valeurBien: "200000",
      surface: "50",
      hasParking: false,
      valeurParking: "15000",
    });

    expect(metrics.hasParking).toBe(false);
    expect(metrics.prixM2).toBe(4000);
    expect(metrics.prixM2HorsParking).toBe(4000);
  });

  it("calcule le prix au m² hors parking quand parking actif", () => {
    const metrics = calculateProjectMetrics({
      valeurBien: "215000",
      surface: "50",
      hasParking: true,
      valeurParking: "15000",
    });

    expect(metrics.hasParking).toBe(true);
    expect(metrics.coutHorsParking).toBe(200000);
    expect(metrics.prixM2).toBe(4300);
    expect(metrics.prixM2HorsParking).toBe(4000);
  });

  it("applique les gardes-fous sur les valeurs invalides", () => {
    const metrics = calculateProjectMetrics({
      valeurBien: "abc",
      surface: "0",
      hasParking: true,
      valeurParking: "999999",
    });

    expect(metrics.valeurBien).toBe(0);
    expect(metrics.coutHorsParking).toBe(0);
    expect(metrics.prixM2).toBe(0);
    expect(metrics.prixM2HorsParking).toBe(0);
  });
});

describe("getMarketLoanRates", () => {
  it("donne le barème aux durées connues et interpole entre elles", () => {
    expect(getMarketLoanRates(20)).toEqual({
      bon: 3.45,
      moyen: 3.69,
      mauvais: 4.0,
    });
    expect(getMarketLoanRates(22)).toEqual({
      bon: 3.49,
      moyen: 3.7,
      mauvais: 4.08,
    });
    expect(getMarketLoanRates(10)).toEqual({
      bon: 3.25,
      moyen: 3.44,
      mauvais: 3.9,
    });
    expect(getMarketLoanRates(30)).toEqual({
      bon: 3.55,
      moyen: 3.72,
      mauvais: 4.2,
    });
  });
});

describe("resolveProjectInputs", () => {
  const loan = {
    duree: 25,
    tauxAnnuel: 3.69,
    tauxAssuranceAnnuel: 0.35,
    tauxFraisGarantie: 1.5,
    apport: "30000",
    isNeuf: true,
    revenuNetBancaire: "",
  };

  it("reprend les valeurs de Capacité et du marché quand le projet est vide", () => {
    const inputs = resolveProjectInputs({
      project: createDefaultScenario().project,
      loan,
      salaryMetrics: { stableNetMensuel: 3200.4 },
    });

    expect(inputs.revenuNetBancaire).toEqual({
      value: 3200,
      isInherited: true,
    });
    expect(inputs.apport.value).toBe(30000);
    expect(inputs.dureePret).toEqual({ value: 25, isInherited: true });
    expect(inputs.isNeuf).toEqual({ value: true, isInherited: true });
    expect(inputs.tauxFraisGarantie.value).toBe(1.5);
    expect(inputs.tauxAnnuelPret.value).toBe(3.69);
    expect(inputs.tauxAssurancePret.value).toBe(0.35);
    expect(inputs.bonTauxAnnuelPret.value).toBe(3.55);
    expect(inputs.mauvaisTauxAnnuelPret.value).toBe(4.2);
    expect(inputs.bonTauxAssurancePret.value).toBe(0.1);
    expect(inputs.mauvaisTauxAssurancePret.value).toBe(0.45);
  });

  it("privilégie le revenu saisi à l'étape Capacité", () => {
    const inputs = resolveProjectInputs({
      project: {},
      loan: { ...loan, revenuNetBancaire: "4100" },
      salaryMetrics: { stableNetMensuel: 3200 },
    });

    expect(inputs.revenuNetBancaire.value).toBe(4100);
  });

  it("garde les valeurs saisies dans le projet", () => {
    const inputs = resolveProjectInputs({
      project: { dureePret: 15, tauxAnnuelPret: "3,4", isNeuf: false },
      loan,
    });

    expect(inputs.dureePret).toEqual({ value: 15, isInherited: false });
    expect(inputs.tauxAnnuelPret).toMatchObject({
      value: 3.4,
      isInherited: false,
    });
    expect(inputs.isNeuf).toEqual({ value: false, isInherited: false });
    expect(inputs.bonTauxAnnuelPret.value).toBe(3.25);
  });
});

describe("calculateProjectFinancing", () => {
  const base = {
    valeurBien: 250000,
    apport: 30000,
    isNeuf: false,
    tauxFraisGarantiePercent: 2,
    settings: DEFAULT_FACTORY_SETTINGS,
  };

  it("propose le prêt qui équilibre le plan de financement", () => {
    const financing = calculateProjectFinancing(base);

    // (250 000 × 1,08 − 30 000) / 0,98 = 244 897,96 -> arrondi au-dessus
    expect(financing.pretNecessaire).toBe(244898);
    expect(financing.isMontantSaisi).toBe(false);
    expect(financing.fraisNotaire).toBe(20000);
    // Les 4 centimes d'arrondi du prêt sont comptés dans la garantie :
    // coût et financement affichent le même total.
    expect(financing.fraisGarantie).toBeCloseTo(4898, 6);
    expect(financing.coutProjet).toBeCloseTo(financing.financement, 6);
    expect(financing.ecart).toBeCloseTo(0, 6);
    expect(financing.apportCouvreLesFrais).toBe(true);
    expect(financing.loanToValue).toBeCloseTo(97.96, 2);
  });

  it("signale ce qui manque quand le prêt saisi est trop petit", () => {
    const financing = calculateProjectFinancing({
      ...base,
      montantEmprunteSaisi: 200000,
    });

    expect(financing.isMontantSaisi).toBe(true);
    // Coût : 250 000 + 20 000 + 4 000 ; financement : 230 000
    expect(financing.coutProjet).toBe(274000);
    expect(financing.ecart).toBe(-44000);
  });

  it("signale les frais que l'apport ne couvre pas", () => {
    const financing = calculateProjectFinancing({ ...base, apport: 5000 });

    // Frais : notaire 20 000 + garantie ≈ 5 408 ; apport 5 000.
    expect(financing.apportCouvreLesFrais).toBe(false);
    expect(financing.fraisFinancesParPret).toBeCloseTo(
      financing.fraisTotaux - 5000,
      6,
    );
    expect(financing.loanToValue).toBeGreaterThan(100);
  });

  it("calcule le prêt maximum avec les conditions du projet", () => {
    const capacity = calculateProjectCapacity({
      revenu: 4000,
      dureePret: 25,
      rate: 3.72,
      insurance: 0.35,
      settings: DEFAULT_FACTORY_SETTINGS,
    });
    const atTwentyYears = calculateProjectCapacity({
      revenu: 4000,
      dureePret: 20,
      rate: 3.72,
      insurance: 0.35,
      settings: DEFAULT_FACTORY_SETTINGS,
    });

    expect(capacity.seuilPercent).toBeCloseTo(35, 6);
    expect(capacity.mensualiteMax).toBeCloseTo(1400, 6);
    // La mensualité au prêt maximum retombe sur 1 400 €.
    expect(
      calculateLoanSummary(capacity.montantMax, 25, 3.72, 0.35, 4000)
        .monthlyTotal,
    ).toBeCloseTo(1400, 4);
    // Plus long = on emprunte plus : la durée du projet compte.
    expect(capacity.montantMax).toBeGreaterThan(atTwentyYears.montantMax);
  });

  it("ne propose pas de prêt sans valeur de bien", () => {
    const financing = calculateProjectFinancing({ ...base, valeurBien: 0 });

    expect(financing.montantEmprunte).toBe(0);
    expect(financing.loanToValue).toBeNull();
  });
});
