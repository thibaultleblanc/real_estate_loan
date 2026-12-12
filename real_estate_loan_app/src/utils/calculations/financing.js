import { ROUNDING_TOLERANCE_EUR } from "./shared";

// Répartition du financement : qui (apport, prêt) paie quoi (notaire,
// garantie, bien). Comme le demandent les banques, l'apport paie d'abord
// les frais (notaire puis garantie), puis le bien. Le prêt paie le reste.
export const FINANCING_SOURCES = ["apport", "pret"];
export const FINANCING_USES = ["notaire", "garantie", "bien"];

// En dessous d'un centime, un flux n'est qu'un reste d'arrondi.
const MIN_FLOW_VALUE = 0.01;

export function calculateFinancingFlows({
  apport = 0,
  pret = 0,
  fraisNotaire = 0,
  fraisGarantie = 0,
  prixBien = 0,
}) {
  const uses = {
    notaire: Math.max(0, fraisNotaire),
    garantie: Math.max(0, fraisGarantie),
    bien: Math.max(0, prixBien),
  };
  const remainingBySource = {
    apport: Math.max(0, apport),
    pret: Math.max(0, pret),
  };

  const flows = [];
  for (const use of FINANCING_USES) {
    let remainingUse = uses[use];
    for (const source of FINANCING_SOURCES) {
      const value = Math.min(remainingUse, remainingBySource[source]);
      if (value >= MIN_FLOW_VALUE) {
        flows.push({ source, use, value });
        remainingBySource[source] -= value;
        remainingUse -= value;
      }
    }
  }

  const fraisTotaux = uses.notaire + uses.garantie;
  // Part des frais que l'apport ne couvre pas (prêt « à 110 % »).
  const fraisFinancesParPret = flows
    .filter((flow) => flow.source === "pret" && flow.use !== "bien")
    .reduce((sum, flow) => sum + flow.value, 0);

  return {
    flows,
    sources: { apport: Math.max(0, apport), pret: Math.max(0, pret) },
    uses,
    fraisTotaux,
    fraisFinancesParPret,
    apportCouvreLesFrais: fraisFinancesParPret < ROUNDING_TOLERANCE_EUR,
  };
}
