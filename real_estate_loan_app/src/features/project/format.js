import { formatAmount } from "../../utils/calculations";

export const EMPTY_VALUE = "—";

export function formatEuros(value) {
  return `${formatAmount(value, 0)} €`;
}

// Écart en euros, signé : « − » = on paie moins, « + » = on paie plus.
export function formatSignedEuros(value) {
  const rounded = Math.round(value);
  if (rounded === 0) {
    return "0 €";
  }
  return `${rounded < 0 ? "−" : "+"} ${formatAmount(Math.abs(rounded), 0)} €`;
}

// Vert quand on paie moins, rouge quand on paie plus.
export function getGainColor(value) {
  const rounded = Math.round(value);
  if (rounded === 0) {
    return "text.secondary";
  }
  return rounded < 0 ? "success.main" : "error.main";
}
