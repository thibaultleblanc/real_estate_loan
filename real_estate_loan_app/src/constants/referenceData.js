// Données de référence : toutes les valeurs métier du simulateur, avec leur
// date de dernière vérification et leur source. Elles servent de valeurs par
// défaut aux réglages d'usine (roue crantée), où l'utilisateur peut les
// modifier.
//
// Pour actualiser une valeur : changer `value`, mettre la date du jour dans
// `updatedAt` (AAAA-MM-JJ) et indiquer la source.
// `updatedAt: null` = valeur jamais vérifiée contre une source : à contrôler.
// Les sources sont souvent des sites de vulgarisation : recouper avec
// Urssaf, impots.gouv.fr ou service-public.gouv.fr quand c'est possible.

export const REFERENCE_DATA = {
  // --- Salaire ---
  heuresMensuelles: {
    value: 151.67,
    updatedAt: "2026-12-12",
    source: "Code du travail : 35 h × 52 semaines / 12 mois",
  },
  nbMois: {
    value: 12,
    updatedAt: "2026-12-12",
    source:
      "Convention du simulateur : 12 salaires par an (13e mois saisi à part)",
  },
  tauxCadre: {
    value: 0.75,
    updatedAt: "2026-12-12",
    source:
      "Cotisations salariales cadre 2026 : 22 à 25 % du brut (moicombien.fr, barèmes 2026)",
  },
  tauxNonCadre: {
    value: 0.78,
    updatedAt: "2026-12-12",
    source:
      "Cotisations salariales non-cadre 2026 : ~22 % du brut (moicombien.fr, travail-industrie.com)",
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
    updatedAt: "2026-12-12",
    source:
      "Barème IR 2026 sur revenus 2025 (loi de finances 2026, seuils +0,9 %)",
  },
  tauxCsgCrdsNonDeductible: {
    value: 0.029,
    updatedAt: "2026-12-12",
    source: "Service-public.gouv.fr : CSG non déductible 2,4 % + CRDS 0,5 %",
  },
  assietteCsgSalaire: {
    value: 0.9825,
    updatedAt: "2026-12-12",
    source:
      "Urssaf 2026, relayé par Bpifrance : 98,25 % du brut (jusqu'à 4 PASS, soit 192 240 €)",
  },
  tauxCsgCrdsEpargneSalariale: {
    value: 0.097,
    updatedAt: "2026-12-12",
    source:
      "CSG 9,2 % + CRDS 0,5 % sur intéressement et participation, inchangé en 2026 (Urssaf, relayé par signal-alpha.fr)",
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
    updatedAt: "2026-12-12",
    source:
      "HCSF 2026 : 35 % des revenus, assurance comprise (règle inchangée)",
  },
  dureeMinAnnees: {
    value: 10,
    updatedAt: "2026-12-12",
    source: "Choix du simulateur",
  },
  dureeMaxAnnees: {
    value: 25,
    updatedAt: "2026-12-12",
    source: "HCSF 2026 : 25 ans (27 ans en VEFA ou avec gros travaux)",
  },
  fraisGarantie: {
    value: 0.02,
    updatedAt: "2026-12-12",
    source:
      "Caution ~1 à 1,3 %, hypothèque 1,5 à 2 % du prêt : valeur prudente (Selectra, SeLoger)",
  },
  fraisNotaireNeuf: {
    value: 0.025,
    updatedAt: "2026-12-12",
    source:
      "2 à 3 % dans le neuf en 2026, dégressif avec le prix (PAP, Capifrance)",
  },
  fraisNotaireAncien: {
    value: 0.08,
    updatedAt: "2026-12-12",
    source:
      "7 à 8 % dans l'ancien : DMTO à 5,80665 % dans 97 départements (Crédit Agricole, 2026)",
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
