import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import Project from "./Project";
import { createDefaultScenario } from "../../utils/scenario/model";
import {
  calculateProjectCapacity,
  calculateProjectFinancing,
  formatAmount,
} from "../../utils/calculations";
import { DEFAULT_FACTORY_SETTINGS } from "../../utils/factorySettings";

// Texte affiché d'un montant (format français, espaces normalisés).
const euros = (value) => `${formatAmount(value, 0).replace(/\s/g, " ")} €`;

function renderProject(projectOverrides = {}) {
  const scenario = createDefaultScenario();

  render(
    <Project
      project={{ ...scenario.project, ...projectOverrides }}
      loan={scenario.loan}
      settings={scenario.settings}
      salaryMetrics={{ stableNetMensuel: 4000 }}
      onFieldChange={vi.fn()}
    />,
  );
}

describe("Project", () => {
  it("invite à saisir le bien tant qu'il est vide", () => {
    renderProject();

    expect(
      screen.getByText(/renseignez la valeur du bien pour voir le plan/i),
    ).toBeInTheDocument();
  });

  it("affiche un plan équilibré avec le prêt nécessaire", () => {
    renderProject({ valeurBien: "200000" });

    expect(screen.getByText("Prêt nécessaire")).toBeInTheDocument();
    expect(screen.getByText("Plan équilibré")).toBeInTheDocument();
  });

  it("signale ce qui manque quand le prêt saisi ne suffit pas", () => {
    renderProject({ valeurBien: "200000", montantEmprunte: "100000" });

    expect(screen.getByText(/il manque/i)).toBeInTheDocument();
  });

  it("préremplit les taux depuis Capacité et le marché", () => {
    renderProject({ valeurBien: "200000" });

    expect(screen.getByPlaceholderText("3,69")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("3,45")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("4")).toBeInTheDocument();
  });

  it("simule un rabais sur le prix avec le curseur", () => {
    renderProject({ valeurBien: "200000" });

    expect(screen.getByText("Négociation")).toBeInTheDocument();
    expect(screen.getByText(/gain cumulé/i)).toBeInTheDocument();

    const slider = screen.getByRole("slider", { name: "Rabais sur le prix" });
    fireEvent.change(slider, { target: { value: 10000 } });

    expect(screen.getByText("(5,0 %)")).toBeInTheDocument();
    expect(screen.getByText(/prix négocié : 190 000 €/i)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /revenir aux conditions du dessus/i }),
    ).toBeInTheDocument();
  });

  it("affiche les montants au format français", () => {
    renderProject({ valeurBien: "200000" });

    expect(screen.getAllByText("200 000 €").length).toBeGreaterThan(0);
  });

  it("alerte quand l'apport ne couvre pas les frais", () => {
    renderProject({ valeurBien: "200000", apport: "0" });

    expect(
      screen.getByText(/l'apport ne couvre pas les frais/i),
    ).toBeInTheDocument();
  });

  it("n'alerte pas quand l'apport couvre les frais", () => {
    renderProject({ valeurBien: "200000", apport: "60000" });

    expect(
      screen.queryByText(/l'apport ne couvre pas les frais/i),
    ).not.toBeInTheDocument();
  });

  it("affiche le même total pour le coût et le financement", () => {
    renderProject({ valeurBien: "200000", apport: "60000" });
    const financing = calculateProjectFinancing({
      valeurBien: 200000,
      apport: 60000,
      isNeuf: false,
      tauxFraisGarantiePercent: DEFAULT_FACTORY_SETTINGS.fraisGarantie * 100,
      settings: DEFAULT_FACTORY_SETTINGS,
    });

    expect(screen.getAllByText(euros(financing.financement))).toHaveLength(2);
  });

  it("calcule le prêt maximum avec la durée du projet", () => {
    renderProject({ valeurBien: "200000", dureePret: "25" });
    const capacity = calculateProjectCapacity({
      revenu: 4000,
      dureePret: 25,
      rate: 3.72,
      insurance: DEFAULT_FACTORY_SETTINGS.assuranceMoyenne,
      settings: DEFAULT_FACTORY_SETTINGS,
    });

    expect(
      screen.getByText(
        new RegExp(`prêt maximum.*: ${euros(capacity.montantMax)}`, "i"),
      ),
    ).toBeInTheDocument();
  });

  it("compare les conditions dans un seul tableau", () => {
    renderProject({ valeurBien: "200000" });
    const table = screen.getByRole("table", {
      name: "Comparatif Bon / Actuel / Mauvais",
    });

    expect(table).toHaveTextContent("Mensualité");
    expect(table).toHaveTextContent("Coût du crédit");
    expect(table).toHaveTextContent("Taux d'endettement");
  });
});
