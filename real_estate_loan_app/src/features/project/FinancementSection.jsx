import { Box } from "@mui/material";
import { formatNumber } from "../../utils/calculations";
import {
  PROJECT_LABELS,
  PROJECT_NUMERIC_BOUNDS,
} from "../../constants/project";
import FieldsetSection from "./FieldsetSection";
import InheritedField from "./InheritedField";

const formatEurosInput = (value) => formatNumber(value, 0);

// Apport, garantie, montant emprunté et revenu (qui sert au taux
// d'endettement), en grille 2 × 2.
function FinancementSection({
  project,
  inputs,
  financing,
  inheritedSource,
  onFieldChange,
}) {
  const amountProps = {
    formatInherited: formatEurosInput,
    step: PROJECT_NUMERIC_BOUNDS.stepCurrency,
    onFieldChange,
  };

  return (
    <FieldsetSection title={PROJECT_LABELS.sectionFinancement}>
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", sm: "repeat(2, minmax(0, 1fr))" },
          gap: 1.5,
        }}
      >
        <InheritedField
          label="Apport (€)"
          field="apport"
          ownValue={project?.apport}
          resolved={inputs.apport}
          source={inheritedSource}
          {...amountProps}
        />
        <InheritedField
          label="Frais de garantie (%)"
          field="tauxFraisGarantie"
          ownValue={project?.tauxFraisGarantie}
          resolved={inputs.tauxFraisGarantie}
          source={inheritedSource}
          onFieldChange={onFieldChange}
        />
        <InheritedField
          label={PROJECT_LABELS.fieldMontantEmprunte}
          field="montantEmprunte"
          ownValue={project?.montantEmprunte}
          resolved={{
            value: financing.pretNecessaire,
            isInherited: !financing.isMontantSaisi,
          }}
          source="le prêt nécessaire"
          {...amountProps}
        />
        <InheritedField
          label={PROJECT_LABELS.fieldRevenuNetBancaire}
          field="revenuNetBancaire"
          ownValue={project?.revenuNetBancaire}
          resolved={inputs.revenuNetBancaire}
          source={inheritedSource}
          {...amountProps}
        />
      </Box>
    </FieldsetSection>
  );
}

export default FinancementSection;
