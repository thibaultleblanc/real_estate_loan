import {
  Box,
  FormControlLabel,
  Switch,
  TextField,
  Typography,
} from "@mui/material";
import { formatAmount, formatPercent } from "../../utils/calculations";
import {
  PROJECT_FORMAT,
  PROJECT_LABELS,
  PROJECT_NUMERIC_BOUNDS,
} from "../../constants/project";
import FieldsetSection from "./FieldsetSection";

// Prix au m², mis en avant en bas de la carte « Bien ».
function PrixM2Highlight({ prixM2, prixM2HorsParking }) {
  if (!(prixM2 > 0)) {
    return null;
  }

  return (
    <Box
      sx={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "baseline",
        flexWrap: "wrap",
        gap: 1,
        px: 1,
        py: 0.75,
        mt: 1.5,
        borderRadius: 1,
        bgcolor: "action.hover",
        borderLeft: "3px solid",
        borderColor: "primary.main",
      }}
    >
      <Typography variant="body2" sx={{ fontWeight: 600 }}>
        Prix au m²
      </Typography>
      <Box sx={{ textAlign: "right" }}>
        <Typography
          sx={{ fontSize: "1.1rem", fontWeight: 700, color: "primary.main" }}
        >
          {formatAmount(prixM2, PROJECT_FORMAT.currencyDigits)} € / m²
        </Typography>
        {prixM2HorsParking > 0 && (
          <Typography variant="caption" sx={{ color: "text.secondary" }}>
            {formatAmount(prixM2HorsParking, PROJECT_FORMAT.currencyDigits)} € /
            m² hors parking
          </Typography>
        )}
      </Box>
    </Box>
  );
}

function AmountField({ label, field, value, step, onFieldChange, ...props }) {
  return (
    <TextField
      label={label}
      type="number"
      value={value ?? ""}
      onChange={(event) => onFieldChange(field, event.target.value)}
      size="small"
      slotProps={{ htmlInput: { min: PROJECT_NUMERIC_BOUNDS.min, step } }}
      {...props}
    />
  );
}

function BienSection({
  project,
  metrics,
  isNeuf,
  tauxNotaire,
  inheritedSource,
  onFieldChange,
}) {
  const { hasParking, prixM2, prixM2HorsParking } = metrics;

  return (
    <FieldsetSection title={PROJECT_LABELS.sectionBien}>
      <AmountField
        label={PROJECT_LABELS.fieldValeurBien}
        field="valeurBien"
        value={project?.valeurBien}
        step={PROJECT_NUMERIC_BOUNDS.stepCurrency}
        onFieldChange={onFieldChange}
        sx={{ mb: 2, width: "100%" }}
      />
      <AmountField
        label={PROJECT_LABELS.fieldSurface}
        field="surface"
        value={project?.surface}
        step={PROJECT_NUMERIC_BOUNDS.stepSurface}
        onFieldChange={onFieldChange}
        sx={{ mb: 1.5, width: "100%" }}
      />

      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          gap: 1.5,
          mb: 1,
          flexDirection: { xs: "column", sm: "row" },
        }}
      >
        <FormControlLabel
          control={
            <Switch
              checked={hasParking}
              onChange={(event) =>
                onFieldChange("hasParking", event.target.checked)
              }
              color="primary"
            />
          }
          label={PROJECT_LABELS.parking}
          sx={{ m: 0, minWidth: "8rem" }}
        />
        <AmountField
          label={PROJECT_LABELS.fieldValeurParking}
          field="valeurParking"
          value={project?.valeurParking}
          step={PROJECT_NUMERIC_BOUNDS.stepCurrency}
          onFieldChange={onFieldChange}
          disabled={!hasParking}
          sx={{ width: "100%" }}
        />
      </Box>

      <FormControlLabel
        control={
          <Switch
            checked={isNeuf.value}
            onChange={(event) => onFieldChange("isNeuf", event.target.checked)}
            color="primary"
          />
        }
        label={`${isNeuf.value ? "Logement neuf" : "Logement ancien"} (notaire ${formatPercent(tauxNotaire)} %)`}
        sx={{ m: 0 }}
      />
      {isNeuf.isInherited && (
        <Typography
          variant="caption"
          sx={{ color: "text.secondary", display: "block" }}
        >
          Repris : {inheritedSource}
        </Typography>
      )}
      <PrixM2Highlight
        prixM2={prixM2}
        prixM2HorsParking={hasParking ? prixM2HorsParking : 0}
      />
    </FieldsetSection>
  );
}

export default BienSection;
