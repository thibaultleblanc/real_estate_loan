export const FACTORY_TAX_BRACKETS = [
  { upTo: 11600, rate: 0 },
  { upTo: 29579, rate: 0.11 },
  { upTo: 84577, rate: 0.3 },
  { upTo: 181917, rate: 0.41 },
  { upTo: null, rate: 0.45 },
];

export const DEFAULT_FACTORY_SETTINGS = {
  heuresMensuelles: 151.67,
  nbMois: 12,
  tauxCadre: 0.75,
  tauxNonCadre: 0.77,
  tauxEndettement: 0.35,
  fraisGarantie: 0.02,
  fraisNotaireNeuf: 0.02,
  fraisNotaireAncien: 0.08,
  // Part de la CSG/CRDS sur salaire non déductible de l'impôt (2,4 % + 0,5 %),
  // appliquée sur 98,25 % du brut.
  tauxCsgCrdsNonDeductible: 0.029,
  // CSG/CRDS sur intéressement, participation, abondement, prime de partage.
  tauxCsgCrdsEpargneSalariale: 0.097,
  // Abattement forfaitaire pour frais professionnels (revenus 2025).
  abattementFraisProTaux: 0.1,
  abattementFraisProPlancher: 509,
  abattementFraisProPlafond: 14555,
  taxBrackets: FACTORY_TAX_BRACKETS.map((bracket) => ({ ...bracket })),
};
