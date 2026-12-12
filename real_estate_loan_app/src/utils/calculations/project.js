import {
  getMarketInsuranceRates,
  getMarketLoanRates,
} from "../../constants/marketRates";
import { NEGOTIATION_STEPS } from "../../constants/project";
import { DEFAULT_FACTORY_SETTINGS } from "../factorySettings";
import { DEFAULT_SCENARIO } from "../scenario/model";
import { calculateLoanSummary, clampDuree } from "./loan";
import {
  MAX_FRAIS_GARANTIE_PERCENT,
  parseAmount,
  parsePositiveAmount,
} from "./shared";

export function calculateProjectMetrics(project = {}) {
  const valeurBien = Math.max(0, parseAmount(project.valeurBien));
  const surface = Math.max(0, parseAmount(project.surface));
  const hasParking = Boolean(project.hasParking);
  const valeurParking = hasParking
    ? Math.max(0, parseAmount(project.valeurParking))
    : 0;

  const coutHorsParking = hasParking
    ? Math.max(0, valeurBien - valeurParking)
    : valeurBien;

  const prixM2 = surface > 0 ? valeurBien / surface : 0;
  const prixM2HorsParking = surface > 0 ? coutHorsParking / surface : 0;

  return {
    valeurBien,
    surface,
    hasParking,
    valeurParking,
    coutHorsParking,
    prixM2,
    prixM2HorsParking,
  };
}

function isEmpty(value) {
  return value === undefined || value === null || String(value).trim() === "";
}

// Valeur saisie dans l'étape Projet, sinon valeur reprise d'ailleurs.
function resolve(ownValue, inheritedValue) {
  return isEmpty(ownValue)
    ? { value: inheritedValue, isInherited: true }
    : { value: parsePositiveAmount(ownValue), isInherited: false };
}

// L'étape Projet est la suite de l'étape Capacité : chaque champ laissé vide
// reprend la valeur de Capacité (ou du marché pour les taux bon / mauvais).
export function resolveProjectInputs({
  project = {},
  loan = {},
  salaryMetrics = {},
  settings = DEFAULT_FACTORY_SETTINGS,
}) {
  const revenuCapacite =
    parsePositiveAmount(loan.revenuNetBancaire) ||
    Math.round(salaryMetrics.stableNetMensuel || 0);

  const dureeResolved = resolve(
    project.dureePret,
    clampDuree(
      parsePositiveAmount(loan.duree) || DEFAULT_SCENARIO.loan.duree,
      settings,
    ),
  );
  const duree = clampDuree(dureeResolved.value, settings);
  const marketRates = getMarketLoanRates(duree, settings);
  const marketInsurance = getMarketInsuranceRates(settings);

  const isNeufInherited = typeof project.isNeuf !== "boolean";

  return {
    revenuNetBancaire: resolve(project.revenuNetBancaire, revenuCapacite),
    apport: resolve(project.apport, parsePositiveAmount(loan.apport)),
    dureePret: { value: duree, isInherited: dureeResolved.isInherited },
    isNeuf: {
      value: isNeufInherited ? Boolean(loan.isNeuf) : project.isNeuf,
      isInherited: isNeufInherited,
    },
    tauxFraisGarantie: resolve(
      project.tauxFraisGarantie,
      parsePositiveAmount(loan.tauxFraisGarantie),
    ),
    // Taux de Capacité s'il a été saisi, sinon taux moyen du marché pour la
    // durée du projet.
    tauxAnnuelPret: {
      ...resolve(
        project.tauxAnnuelPret,
        isEmpty(loan.tauxAnnuel)
          ? marketRates.moyen
          : parsePositiveAmount(loan.tauxAnnuel),
      ),
      inheritedFrom: isEmpty(loan.tauxAnnuel) ? "marche" : "capacite",
    },
    bonTauxAnnuelPret: resolve(project.bonTauxAnnuelPret, marketRates.bon),
    mauvaisTauxAnnuelPret: resolve(
      project.mauvaisTauxAnnuelPret,
      marketRates.mauvais,
    ),
    tauxAssurancePret: resolve(
      project.tauxAssurancePret,
      parsePositiveAmount(loan.tauxAssuranceAnnuel),
    ),
    bonTauxAssurancePret: resolve(
      project.bonTauxAssurancePret,
      marketInsurance.bon,
    ),
    mauvaisTauxAssurancePret: resolve(
      project.mauvaisTauxAssurancePret,
      marketInsurance.mauvais,
    ),
  };
}

// Plan de financement d'un bien précis : ce qu'il coûte (prix + notaire +
// garantie) face à ce qui le finance (apport + prêt).
// Sans montant saisi, le prêt proposé est celui qui équilibre le plan :
// prêt = (prix × (1 + notaire) − apport) / (1 − garantie),
// la garantie portant sur le montant emprunté.
export function calculateProjectFinancing({
  valeurBien = 0,
  apport = 0,
  isNeuf = false,
  tauxFraisGarantiePercent = 0,
  montantEmprunteSaisi = null,
  settings = DEFAULT_FACTORY_SETTINGS,
}) {
  const tauxNotaire = isNeuf
    ? settings.fraisNotaireNeuf
    : settings.fraisNotaireAncien;
  const tauxGarantie =
    Math.min(MAX_FRAIS_GARANTIE_PERCENT, tauxFraisGarantiePercent) / 100;
  const fraisNotaire = valeurBien * tauxNotaire;

  const pretNecessaire =
    valeurBien > 0
      ? Math.max(
          0,
          Math.ceil((valeurBien + fraisNotaire - apport) / (1 - tauxGarantie)),
        )
      : 0;
  const isMontantSaisi =
    montantEmprunteSaisi !== null && montantEmprunteSaisi > 0;
  const montantEmprunte = isMontantSaisi ? montantEmprunteSaisi : pretNecessaire;

  const fraisGarantie = montantEmprunte * tauxGarantie;
  const coutProjet = valeurBien + fraisNotaire + fraisGarantie;
  const financement = apport + montantEmprunte;
  // > 0 : excédent ; < 0 : il manque de l'argent.
  const ecart = financement - coutProjet;
  const loanToValue =
    valeurBien > 0 ? (montantEmprunte / valeurBien) * 100 : null;

  return {
    tauxNotaire,
    fraisNotaire,
    tauxGarantie,
    fraisGarantie,
    coutProjet,
    apport,
    montantEmprunte,
    isMontantSaisi,
    pretNecessaire,
    financement,
    ecart,
    loanToValue,
  };
}

// Ce que la négociation change, par rapport aux conditions actuelles.
// Valeurs négatives = on paie moins. « total » = intérêts + assurance
// (+ remboursement du capital en moins pour le rabais sur le prix).
export function calculateNegotiationGains({
  financingInput,
  montantEmprunte,
  dureePret,
  current,
  good,
  bad,
  steps = NEGOTIATION_STEPS,
}) {
  if (!(montantEmprunte > 0) || !(dureePret > 0)) {
    return null;
  }

  const summarize = (amount, { rate, insurance }) =>
    calculateLoanSummary(amount, dureePret, rate, insurance, 0);
  const base = summarize(montantEmprunte, current);
  const compareTo = (summary) => ({
    monthly: summary.monthlyTotal - base.monthlyTotal,
    total: summary.totalLoanCost - base.totalLoanCost,
  });

  const lowerRate = {
    rate: Math.max(0, current.rate - steps.tauxPoints),
    insurance: current.insurance,
  };

  // Rabais sur le prix : l'apport ne bouge pas, donc le prêt baisse du
  // prix en moins, des frais de notaire et de garantie en moins.
  const valeurBien = financingInput.valeurBien;
  const rabais = Math.min(steps.rabaisPrix, valeurBien);
  let price = null;
  if (rabais > 0) {
    const before = calculateProjectFinancing({
      ...financingInput,
      montantEmprunteSaisi: null,
    });
    const after = calculateProjectFinancing({
      ...financingInput,
      valeurBien: valeurBien - rabais,
      montantEmprunteSaisi: null,
    });
    const pretEnMoins = before.pretNecessaire - after.pretNecessaire;
    const reduced = summarize(
      Math.max(0, montantEmprunte - pretEnMoins),
      current,
    );
    const effect = compareTo(reduced);
    price = {
      rabais,
      pretEnMoins,
      notaireEnMoins: before.fraisNotaire - after.fraisNotaire,
      monthly: effect.monthly,
      total: effect.total - pretEnMoins,
    };
  }

  return {
    good: compareTo(summarize(montantEmprunte, good)),
    bad: compareTo(summarize(montantEmprunte, bad)),
    lowerRate: { step: steps.tauxPoints, ...compareTo(summarize(montantEmprunte, lowerRate)) },
    price,
  };
}
