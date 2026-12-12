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

// Format français : espace entre milliers, virgule décimale
// (275 511 € ; 3,69 %). Pour l'affichage seulement : les valeurs des champs
// de saisie restent au format technique (point décimal).
const LOCALE = "fr-FR";
const numberFormats = new Map();

function getNumberFormat(minDigits, maxDigits) {
  const key = `${minDigits}-${maxDigits}`;
  if (!numberFormats.has(key)) {
    numberFormats.set(
      key,
      new Intl.NumberFormat(LOCALE, {
        minimumFractionDigits: minDigits,
        maximumFractionDigits: maxDigits,
      }),
    );
  }
  return numberFormats.get(key);
}

// Nombre sans zéros inutiles : 3.69 -> "3,69", 4 -> "4", 1500 -> "1 500".
export function formatNumber(value, maxDigits = 2) {
  return getNumberFormat(0, maxDigits).format(
    Number.isFinite(value) ? value : 0,
  );
}

// Ratio -> pourcentage lisible, sans zéros inutiles : 0.025 -> "2,5", 0.08 -> "8".
export function formatPercent(ratio, maxDigits = 2) {
  return formatNumber(Number.isFinite(ratio) ? ratio * 100 : 0, maxDigits);
}

export function formatAmount(value, digits = 2) {
  const safeValue = Number.isFinite(value) ? value : 0;
  return getNumberFormat(digits, digits).format(safeValue);
}
