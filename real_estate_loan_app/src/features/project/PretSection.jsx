import { Alert, Box, Slider, Typography } from "@mui/material";
import { PROJECT_LABELS } from "../../constants/project";
import { MARKET_RATES_DATE } from "../../constants/marketRates";
import FieldsetSection from "./FieldsetSection";
import InheritedField from "./InheritedField";

const SOURCE_MARCHE = "Marché";

function isOrdered(good, current, bad) {
  return good <= current && current <= bad;
}

const RATE_GRID_SX = {
  display: "grid",
  gridTemplateColumns: { xs: "1fr", md: "repeat(3, minmax(0, 1fr))" },
  gap: 1.5,
};

// Durée, puis taux et assurances Bon / Actuel / Mauvais.
function PretSection({
  project,
  inputs,
  settings,
  inheritedSource,
  onFieldChange,
}) {
  const dureePret = inputs.dureePret.value;
  const rateProps = { onFieldChange, compact: true };

  const ratesOrdered = isOrdered(
    inputs.bonTauxAnnuelPret.value,
    inputs.tauxAnnuelPret.value,
    inputs.mauvaisTauxAnnuelPret.value,
  );
  const insuranceOrdered = isOrdered(
    inputs.bonTauxAssurancePret.value,
    inputs.tauxAssurancePret.value,
    inputs.mauvaisTauxAssurancePret.value,
  );

  return (
    <FieldsetSection title={PROJECT_LABELS.sectionPret}>
      <Typography gutterBottom sx={{ fontSize: "0.875rem" }}>
        {PROJECT_LABELS.fieldDureePret} : {dureePret}
        {inputs.dureePret.isInherited && (
          <Box
            component="span"
            sx={{ color: "text.secondary", fontSize: "0.75rem", ml: 1 }}
          >
            (repris : {inheritedSource})
          </Box>
        )}
      </Typography>
      <Slider
        aria-label={PROJECT_LABELS.fieldDureePret}
        value={dureePret}
        min={settings.dureeMinAnnees}
        max={settings.dureeMaxAnnees}
        step={1}
        onChange={(_, value) =>
          onFieldChange("dureePret", Array.isArray(value) ? value[0] : value)
        }
        valueLabelDisplay="auto"
        sx={{ mb: 3 }}
      />

      <Box sx={{ ...RATE_GRID_SX, mb: 2 }}>
        <InheritedField
          label={PROJECT_LABELS.fieldBonTauxAnnuelPret}
          field="bonTauxAnnuelPret"
          ownValue={project?.bonTauxAnnuelPret}
          resolved={inputs.bonTauxAnnuelPret}
          source={SOURCE_MARCHE}
          {...rateProps}
        />
        <InheritedField
          label={PROJECT_LABELS.fieldTauxAnnuelPret}
          field="tauxAnnuelPret"
          ownValue={project?.tauxAnnuelPret}
          resolved={inputs.tauxAnnuelPret}
          source={
            inputs.tauxAnnuelPret.inheritedFrom === "marche"
              ? `${SOURCE_MARCHE} (moyen)`
              : inheritedSource
          }
          {...rateProps}
        />
        <InheritedField
          label={PROJECT_LABELS.fieldMauvaisTauxAnnuelPret}
          field="mauvaisTauxAnnuelPret"
          ownValue={project?.mauvaisTauxAnnuelPret}
          resolved={inputs.mauvaisTauxAnnuelPret}
          source={SOURCE_MARCHE}
          {...rateProps}
        />
      </Box>

      <Box sx={RATE_GRID_SX}>
        <InheritedField
          label={PROJECT_LABELS.fieldBonTauxAssurancePret}
          field="bonTauxAssurancePret"
          ownValue={project?.bonTauxAssurancePret}
          resolved={inputs.bonTauxAssurancePret}
          source={SOURCE_MARCHE}
          {...rateProps}
        />
        <InheritedField
          label={PROJECT_LABELS.fieldTauxAssurancePret}
          field="tauxAssurancePret"
          ownValue={project?.tauxAssurancePret}
          resolved={inputs.tauxAssurancePret}
          source={inheritedSource}
          {...rateProps}
        />
        <InheritedField
          label={PROJECT_LABELS.fieldMauvaisTauxAssurancePret}
          field="mauvaisTauxAssurancePret"
          ownValue={project?.mauvaisTauxAssurancePret}
          resolved={inputs.mauvaisTauxAssurancePret}
          source={SOURCE_MARCHE}
          {...rateProps}
        />
      </Box>

      <Typography
        variant="caption"
        sx={{ color: "text.secondary", display: "block", mt: 1 }}
      >
        Case vide : valeur reprise de {inheritedSource} ou des taux du marché (
        {MARKET_RATES_DATE}). Videz une case pour revenir à cette valeur.
      </Typography>

      {(!ratesOrdered || !insuranceOrdered) && (
        <Alert severity="warning" sx={{ mt: 2, py: 0 }}>
          Les {!ratesOrdered ? "taux" : "taux d'assurance"} ne sont pas dans
          l&apos;ordre : on attend Bon ≤ Actuel ≤ Mauvais.
        </Alert>
      )}
    </FieldsetSection>
  );
}

export default PretSection;
