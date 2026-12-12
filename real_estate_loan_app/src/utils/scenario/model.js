import { DEFAULT_FACTORY_SETTINGS } from "../factorySettings";

export const STORAGE_KEY = "real_estate_loan_scenario_v1";
export const SCENARIO_VERSION = 1;

export const DEFAULT_SCENARIO = {
  version: SCENARIO_VERSION,
  currentStep: 0,
  settings: { ...DEFAULT_FACTORY_SETTINGS },
  salary: {
    brutAnnuel: "42000",
    isCadre: true,
    // Vide : taux suggéré d'après le barème.
    tauxImpot: "",
    partsFiscales: "1",
    primes: "",
    primePartageValeur: "",
    interessement: "",
    participation: "",
    abondement: "",
    primesPeePerco: false,
    primePartageValeurPeePerco: false,
    interessementPeePerco: false,
    participationPeePerco: false,
    abondementPeePerco: false,
    primesStable: false,
    primePartageValeurStable: false,
    interessementStable: false,
    participationStable: false,
    abondementStable: false,
  },
  loan: {
    duree: 20,
    // Vide : taux moyen du marché pour la durée choisie (réglages d'usine).
    tauxAnnuel: "",
    // Valeurs initiales tirées des réglages d'usine (données de référence).
    tauxAssuranceAnnuel: DEFAULT_FACTORY_SETTINGS.assuranceMoyenne,
    tauxFraisGarantie:
      Math.round(DEFAULT_FACTORY_SETTINGS.fraisGarantie * 100 * 100) / 100,
    loanToValue: 80,
    apport: "0",
    isNeuf: false,
    revenuNetBancaire: "",
  },
  project: {
    valeurBien: "",
    surface: "",
    hasParking: false,
    valeurParking: "",
    // Champs vides : valeur reprise de l'étape Capacité (ou du marché).
    revenuNetBancaire: "",
    apport: "",
    isNeuf: null,
    tauxFraisGarantie: "",
    montantEmprunte: "",
    dureePret: "",
    bonTauxAnnuelPret: "",
    tauxAnnuelPret: "",
    mauvaisTauxAnnuelPret: "",
    bonTauxAssurancePret: "",
    tauxAssurancePret: "",
    mauvaisTauxAssurancePret: "",
  },
};

export function createDefaultScenario() {
  return JSON.parse(JSON.stringify(DEFAULT_SCENARIO));
}
