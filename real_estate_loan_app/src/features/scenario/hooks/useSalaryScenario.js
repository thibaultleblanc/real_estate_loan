import { useMemo } from "react";
import { calculateSalaryMetrics } from "../../../utils/calculations";

export function useSalaryScenario({ scenario, setScenario }) {
  const salaryMetrics = useMemo(
    () => calculateSalaryMetrics(scenario.salary, scenario.settings),
    [scenario.salary, scenario.settings],
  );

  function updateSalaryField(field, value) {
    setScenario((prev) => ({
      ...prev,
      salary: {
        ...prev.salary,
        [field]: value,
      },
    }));
  }

  return {
    salaryMetrics,
    // Taux d'impôt choisi au curseur (et non plus suggéré par le barème).
    isTaxSliderTouched: salaryMetrics.isTauxImpotManuel,
    updateSalaryField,
  };
}
