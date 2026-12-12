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
  buildRemainingBalanceSeries,
} from "./calculations/loan";
export {
  calculateProjectMetrics,
  calculateNegotiationGains,
  calculateProjectCapacity,
  calculateProjectFinancing,
  getMaxRabais,
  getNegotiationRateBounds,
  resolveProjectInputs,
  simulateNegotiation,
} from "./calculations/project";
export { calculateFinancingFlows } from "./calculations/financing";
export {
  formatAmount,
  formatNumber,
  formatPercent,
  parseAmount,
  parsePositiveAmount,
  ROUNDING_TOLERANCE_EUR,
} from "./calculations/shared";
