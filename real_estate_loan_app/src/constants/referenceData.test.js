import { describe, expect, it } from "vitest";
import { formatReferenceDate, REFERENCE_DATA } from "./referenceData";
import { getMarketLoanRates } from "./marketRates";
import {
  DEFAULT_FACTORY_SETTINGS,
  SETTINGS_FIELDS,
} from "../utils/factorySettings";
import { normalizeScenario } from "../utils/scenario/normalizer";
import { createDefaultScenario } from "../utils/scenario/model";
import { calculateLoanMetrics } from "../utils/calculations";

describe("données de référence", () => {
  it("documente chaque réglage avec une source et une date valide", () => {
    for (const field of SETTINGS_FIELDS) {
      const entry = REFERENCE_DATA[field.key];
      expect(entry, field.key).toBeDefined();
      expect(entry.source, field.key).toBeTruthy();
      if (entry.updatedAt !== null) {
        expect(entry.updatedAt, field.key).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      }
    }
  });

  it("donne des valeurs par défaut dans les bornes de chaque réglage", () => {
    for (const field of SETTINGS_FIELDS) {
      const value = DEFAULT_FACTORY_SETTINGS[field.key];
      expect(value, field.key).toBeGreaterThanOrEqual(field.min);
      expect(value, field.key).toBeLessThanOrEqual(field.max);
    }
  });

  it("formate les dates au format français", () => {
    expect(formatReferenceDate("2026-12-12")).toBe("12/12/2026");
    expect(formatReferenceDate(null)).toBeNull();
  });
});

describe("réglages appliqués aux calculs", () => {
  it("calcule les taux du marché depuis les réglages", () => {
    const settings = { ...DEFAULT_FACTORY_SETTINGS, tauxBon20: 3.0 };

    expect(getMarketLoanRates(20, settings).bon).toBe(3.0);
  });

  it("borne les réglages et la durée du prêt à l'import", () => {
    const normalized = normalizeScenario({
      settings: { tauxEndettement: 5, dureeMaxAnnees: 20 },
      loan: { duree: 25 },
      project: { dureePret: 30 },
    });

    expect(normalized.settings.tauxEndettement).toBe(1);
    expect(normalized.loan.duree).toBe(20);
    expect(normalized.project.dureePret).toBe(20);
  });

  it("prend le taux moyen du marché pour la durée quand le taux est vide", () => {
    const loan = { ...createDefaultScenario().loan, tauxAnnuel: "", duree: 25 };
    const metrics = calculateLoanMetrics({ netMensuel: 4000, loan });

    expect(metrics.isTauxAnnuelInherited).toBe(true);
    expect(metrics.tauxAnnuel).toBe(3.72);

    const typed = calculateLoanMetrics({
      netMensuel: 4000,
      loan: { ...loan, tauxAnnuel: "3.5" },
    });
    expect(typed.isTauxAnnuelInherited).toBe(false);
    expect(typed.tauxAnnuel).toBe(3.5);
  });

  it("reprend l'ancien réglage de taux moyen unique comme taux à 20 ans", () => {
    const normalized = normalizeScenario({ settings: { tauxMarcheMoyen: 3.8 } });

    expect(normalized.settings.tauxMoyen20).toBe(3.8);
    expect(normalized.loan.tauxAnnuel).toBe("");
  });
});
