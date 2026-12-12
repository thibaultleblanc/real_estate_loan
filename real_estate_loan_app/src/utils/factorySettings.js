import {
  getReferenceValues,
  MARKET_RATE_DUREES,
  REFERENCE_DATA,
} from "../constants/referenceData";

// Réglages d'usine : valeurs par défaut tirées des données de référence.
export const DEFAULT_FACTORY_SETTINGS = getReferenceValues();

export const FACTORY_TAX_BRACKETS = DEFAULT_FACTORY_SETTINGS.taxBrackets;

const RATIO = { min: 0, max: 1 };
const PERCENT_RATE = { min: 0, max: 20, step: 0.01 };

// Description des réglages numériques : libellé, bornes et pas de saisie.
// Partagée par le panneau des réglages et la validation des scénarios.
// (Le barème de l'impôt, un tableau, est géré à part.)
export const SETTINGS_SECTIONS = [
  {
    title: "Salaire",
    fields: [
      { key: "heuresMensuelles", label: "Heures mensuelles", min: 1, max: 300, step: 0.01 },
      { key: "nbMois", label: "Nombre de mois", min: 1, max: 24, step: 1 },
      { key: "tauxCadre", label: "Taux net cadre", ...RATIO, step: 0.01 },
      { key: "tauxNonCadre", label: "Taux net non cadre", ...RATIO, step: 0.01 },
    ],
  },
  {
    title: "Impots",
    hasTaxBrackets: true,
    fields: [
      { key: "tauxCsgCrdsNonDeductible", label: "CSG/CRDS non déductible (salaire)", ...RATIO, step: 0.001 },
      { key: "assietteCsgSalaire", label: "Assiette CSG/CRDS (part du brut)", ...RATIO, step: 0.0001 },
      { key: "tauxCsgCrdsEpargneSalariale", label: "CSG/CRDS épargne salariale", ...RATIO, step: 0.001 },
      { key: "abattementFraisProTaux", label: "Abattement frais professionnels", ...RATIO, step: 0.01 },
      { key: "abattementFraisProPlancher", label: "Abattement minimum (€)", min: 0, max: 100000, step: 1 },
      { key: "abattementFraisProPlafond", label: "Abattement maximum (€)", min: 0, max: 1000000, step: 1 },
    ],
  },
  {
    title: "Emprunt",
    fields: [
      { key: "tauxEndettement", label: "Taux d'endettement", ...RATIO, step: 0.01 },
      { key: "dureeMinAnnees", label: "Durée minimum (années)", min: 1, max: 40, step: 1 },
      { key: "dureeMaxAnnees", label: "Durée maximum (années)", min: 1, max: 40, step: 1 },
      { key: "fraisGarantie", label: "Frais de garantie", ...RATIO, step: 0.001 },
    ],
  },
  {
    title: "Frais de notaire",
    fields: [
      { key: "fraisNotaireNeuf", label: "Frais de notaire neuf", ...RATIO, step: 0.01 },
      { key: "fraisNotaireAncien", label: "Frais de notaire ancien", ...RATIO, step: 0.01 },
    ],
  },
  {
    title: "Marché",
    layout: "marketTable",
    fields: [
      { key: "assuranceMoyenne", label: "Assurance moyenne (%)", ...PERCENT_RATE },
      ...MARKET_RATE_DUREES.map((duree) => ({
        key: `tauxBon${duree}`,
        label: `Bon taux ${duree} ans (%)`,
        ...PERCENT_RATE,
      })),
      ...MARKET_RATE_DUREES.map((duree) => ({
        key: `tauxMoyen${duree}`,
        label: `Taux moyen ${duree} ans (%)`,
        ...PERCENT_RATE,
      })),
      ...MARKET_RATE_DUREES.map((duree) => ({
        key: `tauxMauvais${duree}`,
        label: `Mauvais taux ${duree} ans (%)`,
        ...PERCENT_RATE,
      })),
      { key: "assuranceBonne", label: "Bonne assurance (%)", ...PERCENT_RATE },
      { key: "assuranceMauvaise", label: "Mauvaise assurance (%)", ...PERCENT_RATE },
    ],
  },
];

// Présentation en tableau des taux du marché (section « Marché »).
export const MARKET_RATE_TABLE = {
  columns: [
    ...MARKET_RATE_DUREES.map((duree) => `${duree} ans`),
    "Assurance",
  ],
  rows: [
    {
      label: "Bon",
      keys: [
        ...MARKET_RATE_DUREES.map((duree) => `tauxBon${duree}`),
        "assuranceBonne",
      ],
    },
    {
      label: "Moyen",
      keys: [
        ...MARKET_RATE_DUREES.map((duree) => `tauxMoyen${duree}`),
        "assuranceMoyenne",
      ],
    },
    {
      label: "Mauvais",
      keys: [
        ...MARKET_RATE_DUREES.map((duree) => `tauxMauvais${duree}`),
        "assuranceMauvaise",
      ],
    },
  ],
};

export const SETTINGS_FIELDS = SETTINGS_SECTIONS.flatMap(
  (section) => section.fields,
);

export function getSettingReference(key) {
  return REFERENCE_DATA[key] ?? null;
}
