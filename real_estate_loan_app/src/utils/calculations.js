export {
  calculateTaxBreakdown,
  estimateTaxRateFromTaxableIncome,
} from "./calculations/tax";
export { getSalaryRate, calculateSalaryMetrics } from "./calculations/salary";
export {
  getMontantMax,
  calculateLoanMetrics,
  calculateMonthlyPayment,
  calculateLoanSummary,
  buildAmortizationSeries,
} from "./calculations/loan";
export {
  calculateProjectMetrics,
  calculateProjectFinancing,
  clampDuree,
  resolveProjectInputs,
} from "./calculations/project";
export { calculateFinancingFlows } from "./calculations/financing";
export {
  formatAmount,
  parseAmount,
  parsePositiveAmount,
  ROUNDING_TOLERANCE_EUR,
} from "./calculations/shared";
