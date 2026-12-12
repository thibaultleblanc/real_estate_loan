// Constantes techniques (pas des paramètres métier : ceux-là sont dans les
// réglages d'usine, voir constants/referenceData.js).

// La banque annualise les revenus puis divise par 12, quel que soit le
// nombre de salaires versés (13e mois compris).
export const MONTHS_PER_YEAR = 12;

// En dessous de cet écart (€), deux montants sont considérés égaux :
// simple reste d'arrondi.
export const ROUNDING_TOLERANCE_EUR = 1;

// Frais de garantie plausibles, en % du prêt. Au-delà, la saisie est
// considérée comme une erreur (voir le normaliseur).
export const MIN_FRAIS_GARANTIE_PERCENT = 0.1;
export const MAX_FRAIS_GARANTIE_PERCENT = 10;

// Lit un nombre saisi à la française : "1 500,50" -> 1500.5.
// Les espaces (y compris insécables) servent de séparateurs de milliers.
export function parseAmount(value) {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : 0;
  }

  const normalized = String(value ?? "")
    .replace(/[\s  ]/g, "")
    .replace(",", ".");
  const parsed = Number.parseFloat(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
}

// Comme parseAmount, mais jamais négatif (taux, durées, montants saisis).
export function parsePositiveAmount(value) {
  return Math.max(0, parseAmount(value));
}

// Ratio -> pourcentage lisible, sans zéros inutiles : 0.025 -> "2.5", 0.08 -> "8".
export function formatPercent(ratio, maxDigits = 2) {
  if (!Number.isFinite(ratio)) {
    return "0";
  }
  return String(Number((ratio * 100).toFixed(maxDigits)));
}

export function formatAmount(value, digits = 2) {
  if (!Number.isFinite(value)) {
    return (0).toFixed(digits);
  }

  return value.toFixed(digits);
}
