export const PROJECT_LABELS = {
  banner: "Projet immobilier",
  sectionBien: "Bien",
  sectionPret: "Prêt",
  sectionRevenu: "Revenu",
  sectionResume: "Résumé",
  fieldValeurBien: "Valeur du bien (€)",
  fieldSurface: "Surface (m²)",
  fieldValeurParking: "Valeur du parking (€)",
  fieldMontantEmprunte: "Montant emprunté (€)",
  fieldRevenuNetBancaire: "Revenu net bancaire mensuel (€)",
  fieldDureePret: "Durée (années)",
  fieldBonTauxAnnuelPret: "Bon taux (%)",
  fieldTauxAnnuelPret: "Taux annuel (%)",
  fieldMauvaisTauxAnnuelPret: "Mauvais taux (%)",
  fieldBonTauxAssurancePret: "Bonne assurance (%)",
  fieldTauxAssurancePret: "Taux assurance emprunteur (%)",
  fieldMauvaisTauxAssurancePret: "Mauvaise assurance (%)",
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
