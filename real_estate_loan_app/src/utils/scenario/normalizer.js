import { createDefaultScenario, SCENARIO_VERSION } from "./model";
import { clampScenarioStep } from "../../constants/scenarioFlow";
import { clampDuree } from "../calculations/project";
import {
  MAX_FRAIS_GARANTIE_PERCENT,
  MIN_FRAIS_GARANTIE_PERCENT,
} from "../calculations/shared";
import { SETTINGS_FIELDS } from "../factorySettings";

// Frais de garantie en % du prêt (une garantie réelle va de ~0,5 % à 3 %).
// - Sous le minimum : ancien fichier en ratio (0.02 = 2 %), on convertit.
// - Au-dessus du maximum : une ancienne version multipliait par 100 toute
//   valeur <= 1 (1 % rechargé à 100 %), on annule ce x100.

function normalizeFraisGarantiePercent(value, fallback) {
  const parsed = Math.max(0, pickNumber(value, fallback));
  if (parsed > 0 && parsed < MIN_FRAIS_GARANTIE_PERCENT) {
    return parsed * 100;
  }

  return parsed > MAX_FRAIS_GARANTIE_PERCENT ? parsed / 100 : parsed;
}

function pickBoolean(value, fallback) {
  return typeof value === "boolean" ? value : fallback;
}

function pickNumber(value, fallback) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number.parseFloat(value.replace(",", "."));
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }

  return fallback;
}

function pickStringOrNumberAsString(value, fallback) {
  if (typeof value === "string") {
    return value;
  }

  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value);
  }

  return fallback;
}

function pickBoundedNumber(value, fallback, min, max) {
  const parsed = pickNumber(value, fallback);
  return Math.min(max, Math.max(min, parsed));
}

function normalizeTaxBrackets(rawTaxBrackets, fallbackTaxBrackets) {
  if (
    !Array.isArray(rawTaxBrackets) ||
    rawTaxBrackets.length !== fallbackTaxBrackets.length
  ) {
    return fallbackTaxBrackets.map((bracket) => ({ ...bracket }));
  }

  let previousUpperBound = 0;

  return fallbackTaxBrackets.map((fallbackBracket, index) => {
    const rawBracket = rawTaxBrackets[index] || {};
    const isLast = index === fallbackTaxBrackets.length - 1;
    const rate = pickBoundedNumber(rawBracket.rate, fallbackBracket.rate, 0, 1);

    if (isLast) {
      return { upTo: null, rate };
    }

    const parsedUpperBound = pickNumber(rawBracket.upTo, fallbackBracket.upTo);
    const upTo = Math.max(previousUpperBound + 1, parsedUpperBound);
    previousUpperBound = upTo;

    return { upTo, rate };
  });
}

export function normalizeScenario(rawScenario) {
  const fallback = createDefaultScenario();

  if (!rawScenario || typeof rawScenario !== "object") {
    return fallback;
  }

  const salaryRaw =
    rawScenario.salary && typeof rawScenario.salary === "object"
      ? rawScenario.salary
      : {};
  const settingsRawInput =
    rawScenario.settings && typeof rawScenario.settings === "object"
      ? rawScenario.settings
      : {};
  // Ancien réglage unique « taux moyen » (20 ans) -> tauxMoyen20.
  const settingsRaw = {
    ...settingsRawInput,
    tauxMoyen20:
      settingsRawInput.tauxMoyen20 ?? settingsRawInput.tauxMarcheMoyen,
  };
  const loanRaw =
    rawScenario.loan && typeof rawScenario.loan === "object"
      ? rawScenario.loan
      : {};
  const projectRaw =
    rawScenario.project && typeof rawScenario.project === "object"
      ? rawScenario.project
      : {};

  // Chaque réglage numérique est borné selon sa description (factorySettings).
  const settings = {
    ...Object.fromEntries(
      SETTINGS_FIELDS.map((field) => [
        field.key,
        pickBoundedNumber(
          settingsRaw[field.key],
          fallback.settings[field.key],
          field.min,
          field.max,
        ),
      ]),
    ),
    taxBrackets: normalizeTaxBrackets(
      settingsRaw.taxBrackets,
      fallback.settings.taxBrackets,
    ),
  };

  return {
    version: SCENARIO_VERSION,
    currentStep: clampScenarioStep(rawScenario.currentStep),
    settings,
    salary: {
      brutAnnuel: pickStringOrNumberAsString(
        salaryRaw.brutAnnuel,
        fallback.salary.brutAnnuel,
      ),
      isCadre: pickBoolean(salaryRaw.isCadre, fallback.salary.isCadre),
      tauxImpot: pickStringOrNumberAsString(
        salaryRaw.tauxImpot,
        fallback.salary.tauxImpot,
      ),
      partsFiscales: pickStringOrNumberAsString(
        salaryRaw.partsFiscales,
        fallback.salary.partsFiscales,
      ),
      primes: pickStringOrNumberAsString(
        salaryRaw.primes,
        fallback.salary.primes,
      ),
      primePartageValeur: pickStringOrNumberAsString(
        salaryRaw.primePartageValeur,
        fallback.salary.primePartageValeur,
      ),
      interessement: pickStringOrNumberAsString(
        salaryRaw.interessement ?? salaryRaw.intpart,
        fallback.salary.interessement,
      ),
      participation: pickStringOrNumberAsString(
        salaryRaw.participation,
        fallback.salary.participation,
      ),
      abondement: pickStringOrNumberAsString(
        salaryRaw.abondement,
        fallback.salary.abondement,
      ),
      primesPeePerco: pickBoolean(
        salaryRaw.primesPeePerco,
        fallback.salary.primesPeePerco,
      ),
      primePartageValeurPeePerco: pickBoolean(
        salaryRaw.primePartageValeurPeePerco,
        fallback.salary.primePartageValeurPeePerco,
      ),
      interessementPeePerco: pickBoolean(
        salaryRaw.interessementPeePerco ?? salaryRaw.isFiscalise,
        fallback.salary.interessementPeePerco,
      ),
      participationPeePerco: pickBoolean(
        salaryRaw.participationPeePerco ?? salaryRaw.isFiscalise,
        fallback.salary.participationPeePerco,
      ),
      abondementPeePerco: pickBoolean(
        salaryRaw.abondementPeePerco,
        fallback.salary.abondementPeePerco,
      ),
      primesStable: pickBoolean(
        salaryRaw.primesStable,
        fallback.salary.primesStable,
      ),
      primePartageValeurStable: pickBoolean(
        salaryRaw.primePartageValeurStable,
        fallback.salary.primePartageValeurStable,
      ),
      interessementStable: pickBoolean(
        salaryRaw.interessementStable,
        fallback.salary.interessementStable,
      ),
      participationStable: pickBoolean(
        salaryRaw.participationStable,
        fallback.salary.participationStable,
      ),
      abondementStable: pickBoolean(
        salaryRaw.abondementStable,
        fallback.salary.abondementStable,
      ),
    },
    loan: {
      duree: clampDuree(
        pickNumber(loanRaw.duree, fallback.loan.duree),
        settings,
      ),
      // Vide = taux moyen du marché pour la durée.
      tauxAnnuel:
        pickNumber(loanRaw.tauxAnnuel, null) === null
          ? fallback.loan.tauxAnnuel
          : Math.max(0, pickNumber(loanRaw.tauxAnnuel, 0)),
      tauxAssuranceAnnuel: Math.max(
        0,
        pickNumber(
          loanRaw.tauxAssuranceAnnuel,
          fallback.loan.tauxAssuranceAnnuel,
        ),
      ),
      tauxFraisGarantie: normalizeFraisGarantiePercent(
        loanRaw.tauxFraisGarantie,
        fallback.loan.tauxFraisGarantie,
      ),
      loanToValue: pickBoundedNumber(
        loanRaw.loanToValue,
        fallback.loan.loanToValue,
        50,
        100,
      ),
      apport: pickStringOrNumberAsString(loanRaw.apport, fallback.loan.apport),
      isNeuf: pickBoolean(loanRaw.isNeuf, fallback.loan.isNeuf),
      revenuNetBancaire: pickStringOrNumberAsString(
        loanRaw.revenuNetBancaire,
        fallback.loan.revenuNetBancaire,
      ),
    },
    project: {
      valeurBien: pickStringOrNumberAsString(
        projectRaw.valeurBien,
        fallback.project.valeurBien,
      ),
      surface: pickStringOrNumberAsString(
        projectRaw.surface,
        fallback.project.surface,
      ),
      hasParking: pickBoolean(
        projectRaw.hasParking,
        fallback.project.hasParking,
      ),
      valeurParking: pickStringOrNumberAsString(
        projectRaw.valeurParking,
        fallback.project.valeurParking,
      ),
      revenuNetBancaire: pickStringOrNumberAsString(
        projectRaw.revenuNetBancaire,
        fallback.project.revenuNetBancaire,
      ),
      montantEmprunte: pickStringOrNumberAsString(
        projectRaw.montantEmprunte,
        fallback.project.montantEmprunte,
      ),
      // Vide = durée reprise de l'étape Capacité.
      dureePret:
        pickNumber(projectRaw.dureePret, null) === null
          ? fallback.project.dureePret
          : clampDuree(pickNumber(projectRaw.dureePret, null), settings),
      apport: pickStringOrNumberAsString(
        projectRaw.apport,
        fallback.project.apport,
      ),
      isNeuf:
        typeof projectRaw.isNeuf === "boolean"
          ? projectRaw.isNeuf
          : fallback.project.isNeuf,
      tauxFraisGarantie: pickStringOrNumberAsString(
        projectRaw.tauxFraisGarantie,
        fallback.project.tauxFraisGarantie,
      ),
      bonTauxAnnuelPret: pickStringOrNumberAsString(
        projectRaw.bonTauxAnnuelPret,
        fallback.project.bonTauxAnnuelPret,
      ),
      tauxAnnuelPret: pickStringOrNumberAsString(
        projectRaw.tauxAnnuelPret,
        fallback.project.tauxAnnuelPret,
      ),
      mauvaisTauxAnnuelPret: pickStringOrNumberAsString(
        projectRaw.mauvaisTauxAnnuelPret,
        fallback.project.mauvaisTauxAnnuelPret,
      ),
      bonTauxAssurancePret: pickStringOrNumberAsString(
        projectRaw.bonTauxAssurancePret,
        fallback.project.bonTauxAssurancePret,
      ),
      tauxAssurancePret: pickStringOrNumberAsString(
        projectRaw.tauxAssurancePret,
        fallback.project.tauxAssurancePret,
      ),
      mauvaisTauxAssurancePret: pickStringOrNumberAsString(
        projectRaw.mauvaisTauxAssurancePret,
        fallback.project.mauvaisTauxAssurancePret,
      ),
    },
  };
}
