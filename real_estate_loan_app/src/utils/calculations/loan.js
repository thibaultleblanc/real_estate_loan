import { DEFAULT_FACTORY_SETTINGS } from "../factorySettings";
import { getMarketLoanRates } from "../../constants/marketRates";
import { calculateFinancingFlows } from "./financing";
import { parsePositiveAmount } from "./shared";

// Durée du prêt ramenée dans les bornes des réglages d'usine.
export function clampDuree(duree, settings = DEFAULT_FACTORY_SETTINGS) {
  const min = settings.dureeMinAnnees ?? DEFAULT_FACTORY_SETTINGS.dureeMinAnnees;
  const max = Math.max(
    min,
    settings.dureeMaxAnnees ?? DEFAULT_FACTORY_SETTINGS.dureeMaxAnnees,
  );
  const value = Number.isFinite(duree) ? Math.round(duree) : min;
  return Math.min(max, Math.max(min, value));
}

// Part de la mensualité (hors assurance) qui rembourse 1 € emprunté.
function getAmortizationFactor(monthCount, monthlyRate) {
  if (monthCount <= 0) {
    return 0;
  }

  return monthlyRate === 0
    ? 1 / monthCount
    : monthlyRate / (1 - Math.pow(1 + monthlyRate, -monthCount));
}

// Mensualité hors assurance d'un prêt amortissable à taux fixe.
export function calculateMonthlyPayment(amount, years, annualRatePercent) {
  const monthCount = Math.max(0, years) * 12;
  if (monthCount <= 0 || amount <= 0) {
    return 0;
  }

  return amount * getAmortizationFactor(monthCount, annualRatePercent / 100 / 12);
}

// Montant empruntable pour une mensualité donnée, assurance comprise
// (assurance calculée sur le capital initial).
export function getMontantMax(
  mensualite,
  duree,
  tauxAnnuel,
  tauxAssuranceAnnuel = 0,
) {
  const monthCount = duree * 12;
  if (monthCount <= 0) {
    return 0;
  }

  const tauxMensuelTotal =
    getAmortizationFactor(monthCount, tauxAnnuel / 12 / 100) +
    Math.max(0, tauxAssuranceAnnuel) / 12 / 100;

  return mensualite / tauxMensuelTotal;
}

// Résumé d'un prêt : mensualités, coût total et taux d'endettement.
// income est le revenu net mensuel ; debtRatio est en %.
export function calculateLoanSummary(
  amount,
  years,
  annualRatePercent,
  insuranceRatePercent,
  income,
) {
  const installments = Math.max(0, years) * 12;
  const monthlyInsurance =
    installments > 0 ? (amount * (insuranceRatePercent / 100)) / 12 : 0;
  const monthlyPayment = calculateMonthlyPayment(
    amount,
    years,
    annualRatePercent,
  );
  const monthlyTotal = monthlyPayment + monthlyInsurance;
  const totalInterest = Math.max(0, monthlyPayment * installments - amount);
  const totalInsurance = monthlyInsurance * installments;
  const totalLoanCost = totalInterest + totalInsurance;
  const debtRatio = income > 0 ? (monthlyTotal / income) * 100 : null;

  return {
    monthlyInsurance,
    monthlyPayment,
    monthlyTotal,
    totalInterest,
    totalInsurance,
    totalLoanCost,
    debtRatio,
  };
}

// Tableau d'amortissement agrégé par année.
export function buildAmortizationSeries(
  amount,
  years,
  annualRatePercent,
  insuranceRatePercent,
) {
  if (amount <= 0 || years <= 0) {
    return [];
  }

  const monthlyRate = annualRatePercent / 100 / 12;
  const monthlyInsurance = (amount * (insuranceRatePercent / 100)) / 12;
  const monthlyPayment = calculateMonthlyPayment(
    amount,
    years,
    annualRatePercent,
  );
  const monthCount = years * 12;

  let remainingBalance = amount;
  const yearlyBuckets = [];

  for (let monthIndex = 0; monthIndex < monthCount; monthIndex += 1) {
    const interest = remainingBalance * monthlyRate;
    const principal = Math.min(
      remainingBalance,
      Math.max(0, monthlyPayment - interest),
    );
    remainingBalance = Math.max(0, remainingBalance - principal);

    const yearIndex = Math.floor(monthIndex / 12);
    if (!yearlyBuckets[yearIndex]) {
      yearlyBuckets[yearIndex] = {
        year: yearIndex + 1,
        principal: 0,
        interest: 0,
        insurance: 0,
        balance: 0,
      };
    }

    yearlyBuckets[yearIndex].principal += principal;
    yearlyBuckets[yearIndex].interest += interest;
    yearlyBuckets[yearIndex].insurance += monthlyInsurance;
    yearlyBuckets[yearIndex].balance = remainingBalance;
  }

  return yearlyBuckets;
}

// Capital restant dû pour la courbe : un point de départ (année 0 = montant
// emprunté) puis le solde en fin de chaque année.
export function buildRemainingBalanceSeries(amount, amortizationSeries) {
  if (amount <= 0 || amortizationSeries.length === 0) {
    return [];
  }

  return [
    { year: 0, balance: amount },
    ...amortizationSeries.map(({ year, balance }) => ({ year, balance })),
  ];
}

export function calculateLoanMetrics({
  netMensuel,
  loan,
  settings = DEFAULT_FACTORY_SETTINGS,
}) {
  // Durée ramenée dans les bornes des réglages (qui ont pu changer).
  const duree = clampDuree(loan.duree, settings);

  // Taux vide : taux moyen du marché pour la durée du prêt.
  const isTauxAnnuelInherited =
    loan.tauxAnnuel === undefined ||
    loan.tauxAnnuel === null ||
    String(loan.tauxAnnuel).trim() === "";
  const tauxAnnuel = isTauxAnnuelInherited
    ? getMarketLoanRates(duree, settings).moyen
    : parsePositiveAmount(loan.tauxAnnuel);
  const tauxAssuranceAnnuel = parsePositiveAmount(loan.tauxAssuranceAnnuel);
  // Frais de garantie saisis en % du montant emprunté (ex. 1.5 = 1,5 %).
  // Les réglages d'usine les stockent en ratio (0.02 = 2 %).
  const tauxFraisGarantie =
    loan.tauxFraisGarantie === undefined ||
    loan.tauxFraisGarantie === null ||
    loan.tauxFraisGarantie === ""
      ? (settings.fraisGarantie ?? 0) * 100
      : parsePositiveAmount(loan.tauxFraisGarantie);

  const nbMensualites = duree * 12;
  const mensualiteMax = netMensuel * settings.tauxEndettement;

  const montantMax = getMontantMax(
    mensualiteMax,
    duree,
    tauxAnnuel,
    tauxAssuranceAnnuel,
  );
  const assuranceMensuelle = (montantMax * (tauxAssuranceAnnuel / 100)) / 12;
  const totalAssurance = assuranceMensuelle * nbMensualites;
  const totalRembourse = mensualiteMax * nbMensualites;
  const coutEmprunt = totalRembourse - montantMax;
  const totalInterets = Math.max(0, coutEmprunt - totalAssurance);
  const apportValue = parsePositiveAmount(loan.apport);

  const tauxFraisNotaire = loan.isNeuf
    ? settings.fraisNotaireNeuf
    : settings.fraisNotaireAncien;
  const ltvCible = Math.min(1, Math.max(0.01, (loan.loanToValue ?? 100) / 100));

  // La garantie porte sur le montant emprunté.
  const fraisGarantie = montantMax * (tauxFraisGarantie / 100);

  // Les frais de notaire portent sur le prix du bien. Le budget total
  // (prêt + apport) doit couvrir : prix + notaire(prix) + garantie.
  const capaciteAchatNet = Math.max(
    0,
    (montantMax + apportValue - fraisGarantie) / (1 + tauxFraisNotaire),
  );
  const fraisNotaire = capaciteAchatNet * tauxFraisNotaire;
  const fraisTotaux = fraisGarantie + fraisNotaire;

  // LTV = prêt / prix du bien.
  // Apport attendu : ce qu'il faut ajouter au prêt pour acheter le bien
  // dont le prix donne exactement la LTV cible, frais compris.
  const prixCible = montantMax / ltvCible;
  const apportAttendu = Math.max(
    0,
    prixCible * (1 + tauxFraisNotaire) + fraisGarantie - montantMax,
  );
  const ltvEffectif = capaciteAchatNet > 0 ? montantMax / capaciteAchatNet : 0;

  const financement = calculateFinancingFlows({
    apport: apportValue,
    pret: montantMax,
    fraisNotaire,
    fraisGarantie,
    prixBien: capaciteAchatNet,
  });
  // Tout ce que coûte l'opération : bien + frais + intérêts + assurance
  // (= prêt + apport + intérêts + assurance).
  const coutTotalOperation =
    capaciteAchatNet + fraisTotaux + totalInterets + totalAssurance;

  return {
    duree,
    nbMensualites,
    tauxAnnuel,
    isTauxAnnuelInherited,
    mensualiteMax,
    montantMax,
    totalRembourse,
    coutEmprunt,
    totalInterets,
    tauxAssuranceAnnuel,
    assuranceMensuelle,
    totalAssurance,
    apportValue,
    tauxFraisGarantie,
    fraisGarantie,
    tauxFraisNotaire,
    tauxEndettement: settings.tauxEndettement,
    fraisNotaire,
    fraisTotaux,
    capaciteAchatNet,
    coutTotalOperation,
    financement,
    apportAttendu,
    ltvCible: Math.round(ltvCible * 100),
    ltvEffectif: Math.round(ltvEffectif * 100),
  };
}
