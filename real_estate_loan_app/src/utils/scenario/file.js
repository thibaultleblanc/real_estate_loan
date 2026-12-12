import { normalizeScenario } from "./normalizer";

// Délai avant de libérer le fichier exporté : le libérer dans la foulée du
// clic peut annuler le téléchargement sur certains navigateurs (Safari).
const EXPORT_URL_REVOKE_DELAY_MS = 1000;

// Un scénario contient au moins une de ces sections.
const SCENARIO_SECTIONS = ["salary", "loan", "project", "settings"];

export function exportScenarioToFile(scenario) {
  const safeScenario = normalizeScenario(scenario);
  const payload = {
    ...safeScenario,
    exportedAt: new Date().toISOString(),
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const datePrefix = new Date().toISOString().slice(0, 10);

  link.href = url;
  link.download = `scenario-${datePrefix}.json`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), EXPORT_URL_REVOKE_DELAY_MS);
}

export async function importScenarioFromFile(file) {
  if (!file) {
    throw new Error("Aucun fichier sélectionné.");
  }

  const content = await file.text();
  let parsed;
  try {
    parsed = JSON.parse(content);
  } catch {
    throw new Error("Le fichier JSON est invalide.");
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Le format du scénario est invalide.");
  }

  const hasScenarioSection = SCENARIO_SECTIONS.some(
    (section) => parsed[section] && typeof parsed[section] === "object",
  );
  if (!hasScenarioSection) {
    throw new Error(
      "Ce fichier ne contient pas de scénario : votre scénario actuel est conservé.",
    );
  }

  return normalizeScenario(parsed);
}
