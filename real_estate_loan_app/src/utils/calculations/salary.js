import { DEFAULT_FACTORY_SETTINGS } from "../factorySettings";
import {
  calculateIncomeTax,
  estimateTaxRateFromTaxableIncome,
  normalizePartsFiscales,
} from "./tax";
import { MONTHS_PER_YEAR, parseAmount } from "./shared";

export function getSalaryRate(isCadre, settings = DEFAULT_FACTORY_SETTINGS) {
  return isCadre ? settings.tauxCadre : settings.tauxNonCadre;
}

export function calculateSalaryMetrics(
  salary,
  settings = DEFAULT_FACTORY_SETTINGS,
) {
  const brutValue = parseAmount(salary.brutAnnuel);
  const primesValue = parseAmount(salary.primes);
  const primePartageValeurValue = parseAmount(salary.primePartageValeur);
  const interessementValue = parseAmount(salary.interessement);
  const participationValue = parseAmount(salary.participation);
  const abondementValue = parseAmount(salary.abondement);

  const avantagesBrut =
    primesValue +
    primePartageValeurValue +
    interessementValue +
    participationValue +
    abondementValue;

  const taux = getSalaryRate(salary.isCadre, settings);
  const tauxCsgNonDeductible = settings.tauxCsgCrdsNonDeductible ?? 0;
  const tauxCsgEpargne = settings.tauxCsgCrdsEpargneSalariale ?? 0;
  const assietteCsgSalaire = settings.assietteCsgSalaire ?? 0;

  // Revenu imposable d'un élément de salaire : net + CSG/CRDS non déductible.
  function getTaxableSalaryPart(netAmount, brutAmount) {
    return netAmount + brutAmount * assietteCsgSalaire * tauxCsgNonDeductible;
  }

  const netValue = brutValue * taux;

  // Primes classiques : mêmes cotisations que le salaire.
  const netPrimes = (salary.primesPeePerco ? 1 : taux) * primesValue;
  const taxablePrimes = salary.primesPeePerco
    ? 0
    : getTaxableSalaryPart(netPrimes, primesValue);

  // Épargne salariale : pas de cotisations sociales, seulement la CSG/CRDS,
  // placée ou non. Placée sur PEE/PERCO, elle n'est pas imposable.
  function getEpargneSalariale(amount, isPlaced) {
    const net = amount * (1 - tauxCsgEpargne);
    const taxable = isPlaced ? 0 : net + amount * tauxCsgNonDeductible;
    return { net, taxable };
  }

  const primePartageValeur = getEpargneSalariale(
    primePartageValeurValue,
    salary.primePartageValeurPeePerco,
  );
  const interessement = getEpargneSalariale(
    interessementValue,
    salary.interessementPeePerco,
  );
  const participation = getEpargneSalariale(
    participationValue,
    salary.participationPeePerco,
  );
  const abondement = getEpargneSalariale(
    abondementValue,
    salary.abondementPeePerco,
  );

  const netPrimePartageValeur = primePartageValeur.net;
  const netInteressement = interessement.net;
  const netParticipation = participation.net;
  const netAbondement = abondement.net;

  const avantagesNet =
    netPrimes +
    netPrimePartageValeur +
    netInteressement +
    netParticipation +
    netAbondement;
  const totalBrut = brutValue + avantagesBrut;
  const totalNetAnnuel = netValue + avantagesNet;

  const stableAvantagesNet =
    (salary.primesStable ? netPrimes : 0) +
    (salary.primePartageValeurStable ? netPrimePartageValeur : 0) +
    (salary.interessementStable ? netInteressement : 0) +
    (salary.participationStable ? netParticipation : 0) +
    (salary.abondementStable ? netAbondement : 0);
  const stableNetAnnuel = netValue + stableAvantagesNet;
  // Net imposable (avant abattement de 10 %), base du prélèvement à la source.
  const baseImposableAnnuelle =
    getTaxableSalaryPart(netValue, brutValue) +
    taxablePrimes +
    primePartageValeur.taxable +
    interessement.taxable +
    participation.taxable +
    abondement.taxable;

  const partsFiscales = normalizePartsFiscales(salary.partsFiscales);
  const incomeTax = calculateIncomeTax({
    netImposable: baseImposableAnnuelle,
    partsFiscales,
    settings,
  });
  // Taux du prélèvement à la source : vide = taux suggéré par le barème ;
  // une valeur saisie (curseur) est gardée telle quelle.
  const tauxImpotSuggere = estimateTaxRateFromTaxableIncome(
    baseImposableAnnuelle,
    settings,
    partsFiscales,
  );
  const isTauxImpotManuel =
    salary.tauxImpot !== undefined &&
    salary.tauxImpot !== null &&
    String(salary.tauxImpot).trim() !== "";
  const tauxImpot = isTauxImpotManuel
    ? Math.max(0, Math.min(100, parseAmount(salary.tauxImpot)))
    : tauxImpotSuggere;
  const impotAnnuel = baseImposableAnnuelle * (tauxImpot / 100);
  const totalNetApresImpotAnnuel = totalNetAnnuel - impotAnnuel;

  return {
    taux,
    tauxAffichage: `${((1 - taux) * 100).toFixed(0)} %`,
    tauxImpot,
    tauxImpotSuggere,
    isTauxImpotManuel,
    heuresMensuelles: settings.heuresMensuelles,
    nbMois: settings.nbMois,
    brutValue,
    netValue,
    mensuelBrut: brutValue / settings.nbMois,
    mensuelNet: netValue / settings.nbMois,
    horaireBrut: brutValue / (settings.nbMois * settings.heuresMensuelles),
    horaireNet: netValue / (settings.nbMois * settings.heuresMensuelles),
    annuelBrut: brutValue,
    annuelNet: netValue,
    avantagesBrut,
    avantagesNet,
    totalBrut,
    totalNetAnnuel,
    totalBrutMensuel: totalBrut / settings.nbMois,
    totalNetMensuel: totalNetAnnuel / settings.nbMois,
    stableAvantagesNet,
    stableNetAnnuel,
    // Revenu retenu par la banque : annuel ÷ 12, même avec un 13e mois.
    stableNetMensuel: stableNetAnnuel / MONTHS_PER_YEAR,
    baseImposableAnnuelle,
    baseImposableMensuelle: baseImposableAnnuelle / settings.nbMois,
    partsFiscales,
    abattementFraisPro: incomeTax.abattement,
    revenuImposableAnnuel: incomeTax.revenuImposable,
    impotBaremeAnnuel: incomeTax.totalTax,
    taxBreakdown: incomeTax.breakdown,
    impotAnnuel,
    impotMensuel: impotAnnuel / settings.nbMois,
    totalNetApresImpotAnnuel,
    totalNetApresImpotMensuel: totalNetApresImpotAnnuel / settings.nbMois,
  };
}
