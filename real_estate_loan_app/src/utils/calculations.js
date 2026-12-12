export {
  calculateTaxBreakdown,
  estimateTaxRateFromTaxableIncome,
} from "./calculations/tax";
export { getSalaryRate, calculateSalaryMetrics } from "./calculations/salary";
export {
  getMontantMax,
  calculateLoanMetrics,
  clampDuree,
  calculateMonthlyPayment,
  calculateLoanSummary,
  buildAmortizationSeries,
} from "./calculations/loan";
export {
  calculateProjectMetrics,
  calculateProjectFinancing,
  resolveProjectInputs,
} from "./calculations/project";
export { calculateFinancingFlows } from "./calculations/financing";
export {
  formatAmount,
  formatPercent,
  parseAmount,
  parsePositiveAmount,
  ROUNDING_TOLERANCE_EUR,
} from "./calculations/shared";
