import {
  getMarketInsuranceRates,
  getMarketLoanRates,
} from "../../constants/marketRates";
import {
  NEGOTIATION_SIMULATOR,
  NEGOTIATION_STEPS,
} from "../../constants/project";
import { DEFAULT_FACTORY_SETTINGS } from "../factorySettings";
import { DEFAULT_SCENARIO } from "../scenario/model";
import { calculateLoanSummary, clampDuree, getMontantMax } from "./loan";
import {
  MAX_FRAIS_GARANTIE_PERCENT,
  ROUNDING_TOLERANCE_EUR,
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
  const montantEmprunte = isMontantSaisi
    ? montantEmprunteSaisi
    : pretNecessaire;

  // Le prêt nécessaire est arrondi à l'euro supérieur : ces centimes en
  // trop sont comptés dans la garantie, pour que coût et financement
  // affichent le même total quand le plan est équilibré.
  const fraisGarantie =
    isMontantSaisi || pretNecessaire === 0
      ? montantEmprunte * tauxGarantie
      : montantEmprunte - (valeurBien + fraisNotaire - apport);
  const coutProjet = valeurBien + fraisNotaire + fraisGarantie;
  const financement = apport + montantEmprunte;
  // > 0 : excédent ; < 0 : il manque de l'argent.
  const ecart = financement - coutProjet;
  const loanToValue =
    valeurBien > 0 ? (montantEmprunte / valeurBien) * 100 : null;
  // Frais (notaire + garantie) que l'apport ne couvre pas : ils sont
  // financés par le prêt (prêt « à 110 % »), ce que les banques acceptent
  // rarement.
  const fraisTotaux = fraisNotaire + fraisGarantie;
  const fraisFinancesParPret = Math.max(0, fraisTotaux - apport);
  const apportCouvreLesFrais =
    valeurBien <= 0 || fraisFinancesParPret < ROUNDING_TOLERANCE_EUR;

  return {
    valeurBien,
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
    fraisTotaux,
    fraisFinancesParPret,
    apportCouvreLesFrais,
  };
}

// Prêt maximum avec les conditions du projet (revenu, durée, taux et
// assurance actuels) au seuil d'endettement des réglages.
export function calculateProjectCapacity({
  revenu,
  dureePret,
  rate,
  insurance,
  settings = DEFAULT_FACTORY_SETTINGS,
}) {
  const seuil =
    settings.tauxEndettement ?? DEFAULT_FACTORY_SETTINGS.tauxEndettement;
  const mensualiteMax = Math.max(0, revenu) * seuil;
  return {
    seuilPercent: seuil * 100,
    mensualiteMax,
    montantMax:
      mensualiteMax > 0
        ? getMontantMax(mensualiteMax, dureePret, rate, insurance)
        : 0,
  };
}

// Rabais sur le prix : l'apport ne bouge pas, donc le prêt baisse du prix
// en moins, des frais de notaire et de garantie en moins.
function applyPriceDiscount(financingInput, montantEmprunte, rabais) {
  if (!(rabais > 0)) {
    return { montantEmprunte, pretEnMoins: 0, notaireEnMoins: 0 };
  }

  const before = calculateProjectFinancing({
    ...financingInput,
    montantEmprunteSaisi: null,
  });
  const after = calculateProjectFinancing({
    ...financingInput,
    valeurBien: financingInput.valeurBien - rabais,
    montantEmprunteSaisi: null,
  });
  const pretEnMoins = Math.min(
    montantEmprunte,
    before.pretNecessaire - after.pretNecessaire,
  );

  return {
    montantEmprunte: montantEmprunte - pretEnMoins,
    pretEnMoins,
    notaireEnMoins: before.fraisNotaire - after.fraisNotaire,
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

  const valeurBien = financingInput.valeurBien;
  const rabais = Math.min(steps.rabaisPrix, valeurBien);
  let price = null;
  if (rabais > 0) {
    const discount = applyPriceDiscount(
      financingInput,
      montantEmprunte,
      rabais,
    );
    const effect = compareTo(summarize(discount.montantEmprunte, current));
    price = {
      rabais,
      pretEnMoins: discount.pretEnMoins,
      notaireEnMoins: discount.notaireEnMoins,
      monthly: effect.monthly,
      total: effect.total - discount.pretEnMoins,
    };
  }

  return {
    good: compareTo(summarize(montantEmprunte, good)),
    bad: compareTo(summarize(montantEmprunte, bad)),
    lowerRate: {
      step: steps.tauxPoints,
      ...compareTo(summarize(montantEmprunte, lowerRate)),
    },
    price,
  };
}

// Arrondi au pas, vers le bas ou vers le haut (la tolérance évite que
// 4,4 / 0,01 = 440,000…01 ne passe au pas suivant).
const ROUNDING_EPSILON = 1e-9;
const floorTo = (value, step) =>
  Math.floor(value / step + ROUNDING_EPSILON) * step;
const ceilTo = (value, step) =>
  Math.ceil(value / step - ROUNDING_EPSILON) * step;

// Bornes du curseur de taux (ou d'assurance) : de « bon − 10 % » à
// « mauvais + 10 % », en gardant toujours la valeur actuelle dedans.
export function getNegotiationRateBounds(
  { good, current, bad },
  { rateMargin, rateStep } = NEGOTIATION_SIMULATOR,
) {
  const low = Math.min(good, current, bad);
  const high = Math.max(good, current, bad);
  return {
    min: Math.max(
      0,
      floorTo(Math.min(low * (1 - rateMargin), current), rateStep),
    ),
    max: ceilTo(Math.max(high * (1 + rateMargin), current), rateStep),
  };
}

// Rabais maximum du curseur de prix, arrondi au pas inférieur.
export function getMaxRabais(
  valeurBien,
  { rabaisMaxRatio, rabaisStep } = NEGOTIATION_SIMULATOR,
) {
  if (!(valeurBien > 0)) {
    return 0;
  }
  return Math.floor((valeurBien * rabaisMaxRatio) / rabaisStep) * rabaisStep;
}

// Simulateur : conditions actuelles (partie du dessus) contre conditions
// négociées. Le gain total est découpé dans l'ordre prix → taux → assurance.
// Gains négatifs = on paie moins.
export function simulateNegotiation({
  financingInput,
  montantEmprunte,
  fraisGarantieRatio,
  dureePret,
  revenu,
  current,
  negotiated,
}) {
  if (!(montantEmprunte > 0) || !(dureePret > 0)) {
    return null;
  }

  const summarize = (amount, { rate, insurance }) =>
    calculateLoanSummary(amount, dureePret, rate, insurance, revenu);
  const describe = (prix, amount, summary) => ({
    prix,
    montantEmprunte: amount,
    monthlyTotal: summary.monthlyTotal,
    creditCost: summary.totalLoanCost + amount * fraisGarantieRatio,
    debtRatio: summary.debtRatio,
  });

  const rabais = Math.max(0, negotiated.rabais);
  const discount = applyPriceDiscount(financingInput, montantEmprunte, rabais);
  const amount = discount.montantEmprunte;

  const before = summarize(montantEmprunte, current);
  const afterPrice = summarize(amount, current);
  const afterRate = summarize(amount, {
    rate: negotiated.rate,
    insurance: current.insurance,
  });
  const after = summarize(amount, negotiated);

  // Ce que l'acheteur paie en plus de son apport : capital + intérêts +
  // assurance (la garantie est financée par le prêt).
  const gains = {
    price:
      amount +
      afterPrice.totalLoanCost -
      (montantEmprunte + before.totalLoanCost),
    rate: afterRate.totalLoanCost - afterPrice.totalLoanCost,
    insurance: after.totalLoanCost - afterRate.totalLoanCost,
  };
  gains.total = gains.price + gains.rate + gains.insurance;

  const valeurBien = financingInput.valeurBien;
  return {
    rabais,
    rabaisPercent: valeurBien > 0 ? (rabais / valeurBien) * 100 : 0,
    pretEnMoins: discount.pretEnMoins,
    before: describe(valeurBien, montantEmprunte, before),
    after: describe(valeurBien - rabais, amount, after),
    gains,
  };
}
