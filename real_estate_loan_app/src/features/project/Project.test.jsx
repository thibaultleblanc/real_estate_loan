import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import Project from "./Project";
import { calculateLoanMetrics } from "../../utils/calculations";
import { createDefaultScenario } from "../../utils/scenario/model";

function renderProject(projectOverrides = {}) {
  const scenario = createDefaultScenario();
  const loanMetrics = calculateLoanMetrics({
    netMensuel: 4000,
    loan: scenario.loan,
    settings: scenario.settings,
  });

  render(
    <Project
      project={{ ...scenario.project, ...projectOverrides }}
      loan={scenario.loan}
      loanMetrics={loanMetrics}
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
      screen.getByText(/renseigne la valeur du bien pour voir le plan/i),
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

    expect(screen.getByPlaceholderText("3.69")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("3.45")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("4")).toBeInTheDocument();
  });

  it("simule un rabais sur le prix avec le curseur", () => {
    renderProject({ valeurBien: "200000" });

    expect(screen.getByText("Négociation")).toBeInTheDocument();
    expect(screen.getByText(/gain cumulé/i)).toBeInTheDocument();

    const slider = screen.getByRole("slider", { name: "Rabais sur le prix" });
    fireEvent.change(slider, { target: { value: 10000 } });

    expect(screen.getByText("(5.0 %)")).toBeInTheDocument();
    expect(screen.getByText(/prix négocié : 190000 €/i)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /revenir aux conditions du dessus/i }),
    ).toBeInTheDocument();
  });
});
