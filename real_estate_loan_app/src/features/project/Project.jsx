import { Box, Paper, Typography } from "@mui/material";
import { useState } from "react";
import {
  calculateLoanSummary,
  calculateNegotiationGains,
  calculateProjectCapacity,
  calculateProjectFinancing,
  calculateProjectMetrics,
  parsePositiveAmount,
  resolveProjectInputs,
} from "../../utils/calculations";
import { PROJECT_LABELS } from "../../constants/project";
import BienSection from "./BienSection";
import FinancementSection from "./FinancementSection";
import FinancingPlan from "./FinancingPlan";
import NegotiationSimulator from "./NegotiationSimulator";
import PretSection from "./PretSection";
import ScenarioComparison from "./ScenarioComparison";
import SectionBanner from "./SectionBanner";

const SOURCE_CAPACITE = "Capacité";
const TITLE_SX = { fontSize: "0.875rem", fontWeight: 600, mb: 0.75 };

// Conditions Bon / Actuel / Mauvais, chacune avec son résumé de prêt.
function buildVariants({ inputs, montantEmprunte, dureePret, fraisGarantie }) {
  return [
    {
      key: "good",
      label: PROJECT_LABELS.goodScenario,
      rate: inputs.bonTauxAnnuelPret.value,
      insurance: inputs.bonTauxAssurancePret.value,
    },
    {
      key: "current",
      label: PROJECT_LABELS.currentScenario,
      rate: inputs.tauxAnnuelPret.value,
      insurance: inputs.tauxAssurancePret.value,
    },
    {
      key: "bad",
      label: PROJECT_LABELS.badScenario,
      rate: inputs.mauvaisTauxAnnuelPret.value,
      insurance: inputs.mauvaisTauxAssurancePret.value,
    },
  ].map((variant) => {
    const summary = calculateLoanSummary(
      montantEmprunte,
      dureePret,
      variant.rate,
      variant.insurance,
      inputs.revenuNetBancaire.value,
    );
    return {
      ...variant,
      summary: {
        ...summary,
        // Coût du crédit : intérêts + assurance + garantie.
        totalCreditCost: summary.totalLoanCost + fraisGarantie,
      },
    };
  });
}

function Project({ project, loan, settings, salaryMetrics, onFieldChange }) {
  // Curseurs du simulateur : null = suit les conditions du dessus.
  // Non sauvegardés dans le scénario (c'est un bac à sable).
  const [simulation, setSimulation] = useState({
    rate: null,
    insurance: null,
    rabais: 0,
  });

  const metrics = calculateProjectMetrics(project);
  const inputs = resolveProjectInputs({
    project,
    loan,
    salaryMetrics,
    settings,
  });
  const dureePret = inputs.dureePret.value;

  const financingInput = {
    valeurBien: metrics.valeurBien,
    apport: inputs.apport.value,
    isNeuf: inputs.isNeuf.value,
    tauxFraisGarantiePercent: inputs.tauxFraisGarantie.value,
    montantEmprunteSaisi: parsePositiveAmount(project?.montantEmprunte) || null,
    settings,
  };
  const financing = calculateProjectFinancing(financingInput);
  const montantEmprunte = financing.montantEmprunte;

  const variants = buildVariants({
    inputs,
    montantEmprunte,
    dureePret,
    fraisGarantie: financing.fraisGarantie,
  });
  const [goodVariant, currentVariant, badVariant] = variants;

  const capacity = calculateProjectCapacity({
    revenu: inputs.revenuNetBancaire.value,
    dureePret,
    rate: currentVariant.rate,
    insurance: currentVariant.insurance,
    settings,
  });
  const negotiation = calculateNegotiationGains({
    financingInput,
    montantEmprunte,
    dureePret,
    current: currentVariant,
    good: goodVariant,
    bad: badVariant,
  });

  const sectionProps = {
    project,
    inputs,
    inheritedSource: SOURCE_CAPACITE,
    onFieldChange,
  };

  // Saisies en haut (Bien et Financement, puis Prêt), résultats en dessous
  // (plan de financement, comparatif des conditions), puis la négociation.
  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        gap: 2,
        mt: 2,
        width: "100%",
      }}
    >
      <SectionBanner>{PROJECT_LABELS.banner}</SectionBanner>
      <Box
        sx={{
          display: "flex",
          flexDirection: "column",
          gap: 2,
          width: { xs: "100%", md: "90%" },
          mx: "auto",
        }}
      >
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", md: "repeat(2, minmax(0, 1fr))" },
            gap: 2,
            alignItems: "stretch",
          }}
        >
          <BienSection
            project={project}
            metrics={metrics}
            isNeuf={inputs.isNeuf}
            tauxNotaire={financing.tauxNotaire}
            inheritedSource={SOURCE_CAPACITE}
            onFieldChange={onFieldChange}
          />
          <FinancementSection {...sectionProps} financing={financing} />
        </Box>
        <PretSection {...sectionProps} settings={settings} />
        <FinancingPlan
          financing={financing}
          valeurBien={metrics.valeurBien}
          capacity={capacity}
        />
        <Paper sx={{ p: 1.5 }}>
          <Typography sx={TITLE_SX}>Comparatif des conditions</Typography>
          <ScenarioComparison
            variants={variants}
            hasLoan={montantEmprunte > 0}
            fraisGarantie={financing.fraisGarantie}
            seuilPercent={capacity.seuilPercent}
          />
        </Paper>
      </Box>

      <NegotiationSimulator
        financingInput={financingInput}
        montantEmprunte={montantEmprunte}
        fraisGarantieRatio={financing.tauxGarantie}
        dureePret={dureePret}
        revenu={inputs.revenuNetBancaire.value}
        variants={variants}
        simulation={simulation}
        onSimulationChange={setSimulation}
        negotiation={negotiation}
      />
    </Box>
  );
}

export default Project;
