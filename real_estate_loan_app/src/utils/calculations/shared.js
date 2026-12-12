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

export function formatAmount(value, digits = 2) {
  if (!Number.isFinite(value)) {
    return (0).toFixed(digits);
  }

  return value.toFixed(digits);
}
