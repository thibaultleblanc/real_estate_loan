import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ScenarioView from "./ScenarioView";
import { STORAGE_KEY } from "../../utils/scenario/model";

vi.mock("../loan/RealEstateLoan", () => ({
  default: () => <div>Etape Capacite</div>,
}));

vi.mock("../salary/Salary", () => ({
  default: () => <div>Etape Revenu</div>,
}));

vi.mock("../project/Project", () => ({
  default: () => <div>Etape Projet</div>,
}));

vi.mock("../rentability/Rentability", () => ({
  default: () => <div>Etape Rentabilite</div>,
}));

describe("ScenarioView integration", () => {
  it("gere la navigation sur 4 etapes et persiste currentStep", async () => {
    render(<ScenarioView />);

    const nextButton = screen.getByRole("button", { name: "Suivant" });
    const previousButton = screen.getByRole("button", { name: "Précédent" });

    expect(previousButton).toBeDisabled();
    expect(screen.getByText(/étape 1/i)).toBeInTheDocument();

    fireEvent.click(nextButton);
    fireEvent.click(nextButton);
    fireEvent.click(nextButton);

    expect(nextButton).toBeDisabled();
    expect(screen.getByText(/étape 4/i)).toBeInTheDocument();

    await waitFor(() => {
      const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY));
      expect(stored.currentStep).toBe(3);
    });
  });

  it("supporte export et import puis met a jour l'etape", async () => {
    const createObjectURLSpy = vi
      .spyOn(URL, "createObjectURL")
      .mockReturnValue("blob:scenario");
    const revokeObjectURLSpy = vi
      .spyOn(URL, "revokeObjectURL")
      .mockImplementation(() => {});
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {});

    const { container } = render(<ScenarioView />);

    fireEvent.click(screen.getByRole("button", { name: "Exporter JSON" }));

    expect(createObjectURLSpy).toHaveBeenCalledTimes(1);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    await waitFor(
      () => expect(revokeObjectURLSpy).toHaveBeenCalledWith("blob:scenario"),
      { timeout: 3000 },
    );

    const input = container.querySelector("input[type='file']");
    const file = new File(
      [JSON.stringify({ currentStep: 2, salary: { brutAnnuel: "50000" } })],
      "scenario.json",
      {
        type: "application/json",
      },
    );

    fireEvent.change(input, { target: { files: [file] } });

    await waitFor(() => {
      expect(screen.getByText(/étape 3/i)).toBeInTheDocument();
    });

    await waitFor(() => {
      const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY));
      expect(stored.currentStep).toBe(2);
    });

    createObjectURLSpy.mockRestore();
    revokeObjectURLSpy.mockRestore();
    clickSpy.mockRestore();
  });

  it("refuse un fichier sans scénario et conserve le scénario actuel", async () => {
    window.localStorage.clear();
    const { container } = render(<ScenarioView />);
    fireEvent.click(screen.getByRole("button", { name: "Suivant" }));
    expect(screen.getByText(/étape 2/i)).toBeInTheDocument();

    const input = container.querySelector("input[type='file']");
    const file = new File([JSON.stringify({ foo: 1 })], "autre.json", {
      type: "application/json",
    });
    fireEvent.change(input, { target: { files: [file] } });

    await waitFor(() => {
      expect(
        screen.getByText(/ne contient pas de scénario/i),
      ).toBeInTheDocument();
    });
    expect(screen.getByText(/étape 2/i)).toBeInTheDocument();
  });

  it("demande confirmation avant de réinitialiser", () => {
    window.localStorage.clear();
    render(<ScenarioView />);
    fireEvent.click(screen.getByRole("button", { name: "Suivant" }));

    fireEvent.click(screen.getByRole("button", { name: "Réinitialiser" }));
    expect(screen.getByText(/réinitialiser le scénario \?/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Annuler" }));
    expect(screen.getByText(/étape 2/i)).toBeInTheDocument();
  });
});
