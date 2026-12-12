import {
  DEFAULT_FACTORY_SETTINGS,
  FACTORY_TAX_BRACKETS,
} from "../factorySettings";
import { parseAmount } from "./shared";

function getTaxBrackets(settings = DEFAULT_FACTORY_SETTINGS) {
  if (Array.isArray(settings?.taxBrackets) && settings.taxBrackets.length > 0) {
    return settings.taxBrackets;
  }

  return FACTORY_TAX_BRACKETS;
}

export function calculateTaxBreakdown(
  annualTaxableIncome,
  settings = DEFAULT_FACTORY_SETTINGS,
) {
  const income = Math.max(0, parseAmount(annualTaxableIncome));
  const taxBrackets = getTaxBrackets(settings);

  if (income <= 0) {
    return {
      income: 0,
      brackets: taxBrackets.map((bracket, index) => {
        const lowerBound =
          index === 0 ? 0 : Number(taxBrackets[index - 1].upTo) + 1;
        const upperBound = bracket.upTo;
        const label =
          upperBound === null
            ? `>${lowerBound - 1}`
            : Number.isFinite(upperBound)
              ? `${lowerBound} - ${upperBound}`
              : `>${lowerBound - 1}`;

        return {
          label,
          rate: bracket.rate,
          taxableAmount: 0,
          taxAmount: 0,
        };
      }),
      totalTax: 0,
    };
  }

  let remaining = income;
  let previousUpperBound = 0;
  let totalTax = 0;

  const brackets = taxBrackets.map((bracket, index) => {
    const lowerBound =
      index === 0 ? 0 : Number(taxBrackets[index - 1].upTo) + 1;
    const upperBound =
      bracket.upTo === null ? Number.POSITIVE_INFINITY : bracket.upTo;
    const bracketWidth = upperBound - previousUpperBound;
    const taxableAmount = Math.max(0, Math.min(remaining, bracketWidth));
    const taxAmount = taxableAmount * bracket.rate;
    const label =
      bracket.upTo === null
        ? `>${lowerBound - 1}`
        : Number.isFinite(upperBound)
          ? `${lowerBound} - ${upperBound}`
          : `>${lowerBound - 1}`;

    remaining -= taxableAmount;
    previousUpperBound = upperBound;
    totalTax += taxAmount;

    return {
      label,
      rate: bracket.rate,
      taxableAmount,
      taxAmount,
    };
  });

  return {
    income,
    brackets,
    totalTax,
  };
}

// Taux du prélèvement à la source suggéré, en %, à partir du net imposable.
export function estimateTaxRateFromTaxableIncome(
  netImposable,
  settings = DEFAULT_FACTORY_SETTINGS,
  partsFiscales = PARTS_FISCALES_MIN,
) {
  const { tauxMoyen } = calculateIncomeTax({
    netImposable,
    partsFiscales,
    settings,
  });

  return Math.max(0, Math.min(60, Number((tauxMoyen * 100).toFixed(1))));
}

// Quotient familial : au moins 1 part, par demi-parts.
export const PARTS_FISCALES_MIN = 1;
export const PARTS_FISCALES_STEP = 0.5;

export function normalizePartsFiscales(value) {
  return Math.max(PARTS_FISCALES_MIN, parseAmount(value) || PARTS_FISCALES_MIN);
}

export function calculateAbattementFraisPro(
  netImposable,
  settings = DEFAULT_FACTORY_SETTINGS,
) {
  const income = Math.max(0, parseAmount(netImposable));
  const taux =
    settings.abattementFraisProTaux ??
    DEFAULT_FACTORY_SETTINGS.abattementFraisProTaux;
  const plancher =
    settings.abattementFraisProPlancher ??
    DEFAULT_FACTORY_SETTINGS.abattementFraisProPlancher;
  const plafond =
    settings.abattementFraisProPlafond ??
    DEFAULT_FACTORY_SETTINGS.abattementFraisProPlafond;

  // Le plancher ne peut pas dépasser le revenu lui-même.
  return Math.min(income, Math.min(plafond, Math.max(plancher, income * taux)));
}

// Impôt sur le revenu d'un foyer : abattement de 10 %, puis barème appliqué
// à une part (revenu / parts) et multiplié par le nombre de parts.
// Le plafonnement du quotient familial n'est pas pris en compte.
export function calculateIncomeTax({
  netImposable,
  partsFiscales = PARTS_FISCALES_MIN,
  settings = DEFAULT_FACTORY_SETTINGS,
}) {
  const netImposableValue = Math.max(0, parseAmount(netImposable));
  const parts = normalizePartsFiscales(partsFiscales);
  const abattement = calculateAbattementFraisPro(netImposableValue, settings);
  const revenuImposable = netImposableValue - abattement;
  const breakdownParPart = calculateTaxBreakdown(
    revenuImposable / parts,
    settings,
  );

  const totalTax = breakdownParPart.totalTax * parts;

  return {
    netImposable: netImposableValue,
    abattement,
    revenuImposable,
    parts,
    breakdown: {
      income: revenuImposable,
      brackets: breakdownParPart.brackets.map((bracket) => ({
        ...bracket,
        taxableAmount: bracket.taxableAmount * parts,
        taxAmount: bracket.taxAmount * parts,
      })),
      totalTax,
    },
    totalTax,
    // Taux du prélèvement à la source : impôt / net imposable.
    tauxMoyen: netImposableValue > 0 ? totalTax / netImposableValue : 0,
  };
}
