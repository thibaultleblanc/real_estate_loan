// Données de référence : toutes les valeurs métier du simulateur, avec leur
// date de dernière vérification et leur source. Elles servent de valeurs par
// défaut aux réglages d'usine (roue crantée), où l'utilisateur peut les
// modifier.
//
// Pour actualiser une valeur : changer `value`, mettre la date du jour dans
// `updatedAt` (AAAA-MM-JJ) et indiquer la source.
// `updatedAt: null` = valeur jamais vérifiée contre une source : à contrôler.

export const REFERENCE_DATA = {
  // --- Salaire ---
  heuresMensuelles: {
    value: 151.67,
    updatedAt: null,
    source: "Durée légale : 35 h / semaine",
  },
  nbMois: {
    value: 12,
    updatedAt: null,
    source: "Nombre de salaires par an (hors 13e mois)",
  },
  tauxCadre: {
    value: 0.75,
    updatedAt: null,
    source: "Estimation : ~25 % de cotisations salariales",
  },
  tauxNonCadre: {
    value: 0.77,
    updatedAt: null,
    source: "Estimation : ~23 % de cotisations salariales",
  },

  // --- Impôts ---
  taxBrackets: {
    value: [
      { upTo: 11600, rate: 0 },
      { upTo: 29579, rate: 0.11 },
      { upTo: 84577, rate: 0.3 },
      { upTo: 181917, rate: 0.41 },
      { upTo: null, rate: 0.45 },
    ],
    updatedAt: null,
    source: "Barème de l'impôt sur le revenu (revenus 2025)",
  },
  tauxCsgCrdsNonDeductible: {
    value: 0.029,
    updatedAt: null,
    source: "CSG non déductible 2,4 % + CRDS 0,5 %",
  },
  assietteCsgSalaire: {
    value: 0.9825,
    updatedAt: null,
    source: "Assiette CSG/CRDS : 98,25 % du brut",
  },
  tauxCsgCrdsEpargneSalariale: {
    value: 0.097,
    updatedAt: null,
    source: "CSG 9,2 % + CRDS 0,5 % sur l'épargne salariale",
  },
  abattementFraisProTaux: {
    value: 0.1,
    updatedAt: "2026-12-07",
    source: "BOFiP – déduction forfaitaire de 10 %",
  },
  abattementFraisProPlancher: {
    value: 509,
    updatedAt: "2026-12-07",
    source: "BOFiP – minimum revenus 2025",
  },
  abattementFraisProPlafond: {
    value: 14555,
    updatedAt: "2026-12-07",
    source: "BOFiP – plafond revenus 2025",
  },

  // --- Emprunt ---
  tauxEndettement: {
    value: 0.35,
    updatedAt: null,
    source: "HCSF : 35 % des revenus, assurance comprise",
  },
  dureeMinAnnees: {
    value: 10,
    updatedAt: null,
    source: "Choix du simulateur",
  },
  dureeMaxAnnees: {
    value: 25,
    updatedAt: null,
    source: "HCSF : 25 ans maximum",
  },
  fraisGarantie: {
    value: 0.02,
    updatedAt: null,
    source: "Estimation : caution ou hypothèque",
  },
  fraisNotaireNeuf: {
    value: 0.02,
    updatedAt: null,
    source: "Estimation : 2 à 3 % dans le neuf",
  },
  fraisNotaireAncien: {
    value: 0.08,
    updatedAt: null,
    source: "Estimation : 7 à 8 % dans l'ancien",
  },

  // --- Marché (taux nominaux et assurance en %) ---
  tauxMoyen15: {
    value: 3.44,
    updatedAt: "2026-12-12",
    source:
      "Observatoire Crédit Logement/CSA, nov. 2026 (relayé par la presse, à confirmer)",
  },
  tauxMoyen20: {
    value: 3.69,
    updatedAt: "2026-12-12",
    source: "Observatoire Crédit Logement/CSA, nov. 2026",
  },
  tauxMoyen25: {
    value: 3.72,
    updatedAt: "2026-12-12",
    source: "Observatoire Crédit Logement/CSA, nov. 2026",
  },
  assuranceMoyenne: {
    value: 0.35,
    updatedAt: "2026-12-07",
    source: "Comparateurs : contrat groupe, 30 ans",
  },
  tauxBon15: {
    value: 3.25,
    updatedAt: "2026-12-12",
    source: "CAFPI – taux favorable, déc. 2026",
  },
  tauxBon20: {
    value: 3.45,
    updatedAt: "2026-12-12",
    source: "CAFPI – taux favorable, déc. 2026",
  },
  tauxBon25: {
    value: 3.55,
    updatedAt: "2026-12-12",
    source: "CAFPI – taux favorable, déc. 2026",
  },
  tauxMauvais15: {
    value: 3.9,
    updatedAt: "2026-12-12",
    source: "Crédit Courtier de France, déc. 2026",
  },
  tauxMauvais20: {
    value: 4.0,
    updatedAt: "2026-12-12",
    source: "Crédit Courtier de France, déc. 2026",
  },
  tauxMauvais25: {
    value: 4.2,
    updatedAt: "2026-12-12",
    source: "Crédit Courtier de France, déc. 2026",
  },
  assuranceBonne: {
    value: 0.1,
    updatedAt: "2026-12-12",
    source: "Comparateurs : délégation, 30-40 ans",
  },
  assuranceMauvaise: {
    value: 0.45,
    updatedAt: "2026-12-12",
    source: "Comparateurs : haut des contrats groupe",
  },
};

// Durées (années) du barème de marché :
// tauxBon{duree}, tauxMoyen{duree}, tauxMauvais{duree}.
export const MARKET_RATE_DUREES = [15, 20, 25];

export function getReferenceValues() {
  return Object.fromEntries(
    Object.entries(REFERENCE_DATA).map(([key, entry]) => [
      key,
      JSON.parse(JSON.stringify(entry.value)),
    ]),
  );
}

// "2026-12-12" -> "12/12/2026"
export function formatReferenceDate(isoDate) {
  if (!isoDate) {
    return null;
  }
  const [year, month, day] = isoDate.split("-");
  return `${day}/${month}/${year}`;
}
