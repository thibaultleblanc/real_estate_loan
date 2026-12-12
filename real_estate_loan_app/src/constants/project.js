export const PROJECT_LABELS = {
  banner: "Projet immobilier",
  negotiationBanner: "Négociation",
  sectionBien: "Bien",
  sectionPret: "Prêt",
  sectionRevenu: "Revenu",
  sectionFinancement: "Financement",
  sectionResume: "Résumé",
  fieldValeurBien: "Valeur du bien (€)",
  fieldSurface: "Surface (m²)",
  fieldValeurParking: "Parking (€)",
  fieldMontantEmprunte: "Montant emprunté (€)",
  fieldRevenuNetBancaire: "Revenu net / mois (€)",
  fieldDureePret: "Durée (années)",
  fieldBonTauxAnnuelPret: "Bon taux (%)",
  fieldTauxAnnuelPret: "Taux actuel (%)",
  fieldMauvaisTauxAnnuelPret: "Mauvais taux (%)",
  fieldBonTauxAssurancePret: "Bonne ass. (%)",
  fieldTauxAssurancePret: "Ass. actuelle (%)",
  fieldMauvaisTauxAssurancePret: "Mauvaise ass. (%)",
  estimatedMonthlyInsurance: "Assurance mensuelle estimée",
  monthlyPayment: "Remboursement mensuel",
  maxMonthlyPayment: "Mensualité maximale",
  totalLoanCost: "Coût total de l'emprunt",
  loanToValue: "Loan to Value",
  debtRatio: "Taux d'endettement",
  currentScenario: "Actuel",
  goodScenario: "Bon",
  badScenario: "Mauvais",
  parking: "Parking",
};

export const PROJECT_NUMERIC_BOUNDS = {
  min: 0,
  stepCurrency: 1,
  stepSurface: 0.1,
};

export const PROJECT_FORMAT = {
  currencyDigits: 2,
};

// Pas utilisés dans la tuile « Négociation » (choix d'affichage, pas des
// valeurs de marché).
export const NEGOTIATION_STEPS = {
  tauxPoints: 0.1,
  rabaisPrix: 5000,
};

// Bornes des curseurs du simulateur de négociation.
export const NEGOTIATION_SIMULATOR = {
  // Taux : de « bon − 10 % » à « mauvais + 10 % » (en relatif).
  rateMargin: 0.1,
  rateStep: 0.01,
  // Rabais sur le prix : de 0 à 15 % du prix, par pas de 1 000 €.
  rabaisMaxRatio: 0.15,
  rabaisStep: 1000,
};
