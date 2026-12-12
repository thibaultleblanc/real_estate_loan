import {
  Alert,
  Box,
  FormControlLabel,
  Paper,
  Slider,
  Switch,
  TextField,
  Typography,
} from "@mui/material";
import { useState } from "react";
import {
  calculateNegotiationGains,
  calculateLoanSummary,
  calculateProjectFinancing,
  calculateProjectMetrics,
  formatAmount,
  formatPercent,
  parsePositiveAmount,
  resolveProjectInputs,
  ROUNDING_TOLERANCE_EUR,
} from "../../utils/calculations";
import { DEFAULT_FACTORY_SETTINGS } from "../../utils/factorySettings";
import {
  PROJECT_FORMAT,
  PROJECT_LABELS,
  PROJECT_NUMERIC_BOUNDS,
} from "../../constants/project";
import { MARKET_RATES_DATE } from "../../constants/marketRates";
import { EMPTY_VALUE, formatEuros } from "./format";
import NegotiationSimulator from "./NegotiationSimulator";
import ScenarioComparison from "./ScenarioComparison";
import SectionBanner from "./SectionBanner";

const SOURCE_CAPACITE = "Capacité";
const SOURCE_MARCHE_SHORT = "Marché";

function getTileTitleSx() {
  return {
    fontSize: "0.875rem",
    fontWeight: 600,
    mb: 0.75,
  };
}

function FieldsetSection({ title, children }) {
  return (
    <Box
      component="fieldset"
      sx={{
        border: "1px solid #e0e0e0",
        borderRadius: 2,
        p: 2,
        margin: 0,
      }}
    >
      <Box
        component="legend"
        sx={{
          paddingX: 1,
          marginLeft: "-8px",
          fontSize: "0.875rem",
          fontWeight: 600,
        }}
      >
        {title}
      </Box>
      {children}
    </Box>
  );
}

// Champ qui reprend une valeur d'ailleurs tant qu'il est vide : la valeur
// reprise s'affiche en grisé, et vider le champ la fait revenir.
function InheritedField({
  label,
  field,
  ownValue,
  resolved,
  source,
  formatInherited = (value) => String(value),
  step = "any",
  onFieldChange,
  compact = false,
  sx,
}) {
  const inheritedText = formatInherited(resolved.value);
  // En mode compact (grilles de taux), un libellé court par case ; la
  // façon de revenir à la valeur reprise est expliquée une fois sous la
  // grille.
  let helperText = resolved.isInherited
    ? `Repris : ${source}`
    : `Videz pour reprendre ${source}`;
  if (compact) {
    helperText = resolved.isInherited ? source : "Votre valeur";
  }
  return (
    <TextField
      label={label}
      type="number"
      value={ownValue ?? ""}
      placeholder={inheritedText}
      onChange={(event) => onFieldChange(field, event.target.value)}
      size="small"
      helperText={helperText}
      slotProps={{
        inputLabel: { shrink: true },
        htmlInput: {
          min: PROJECT_NUMERIC_BOUNDS.min,
          step,
          inputMode: "decimal",
        },
      }}
      sx={sx}
    />
  );
}

function isOrdered(good, current, bad) {
  return good <= current && current <= bad;
}

function PlanRow({ label, value, bold = false, sign = "" }) {
  return (
    <Box sx={{ display: "flex", justifyContent: "space-between", gap: 1 }}>
      <Typography variant="body2" sx={{ fontWeight: bold ? 700 : 400 }}>
        {label}
      </Typography>
      <Typography variant="body2" sx={{ fontWeight: bold ? 700 : 400 }}>
        {sign}
        {formatEuros(value)}
      </Typography>
    </Box>
  );
}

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
          sx={{
            fontSize: "1.1rem",
            fontWeight: 700,
            color: "primary.main",
          }}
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

function FinancingPlan({ financing, valeurBien, capaciteMax }) {
  if (valeurBien <= 0) {
    return (
      <Typography variant="body2" sx={{ color: "text.secondary" }}>
        Renseigne la valeur du bien pour voir le plan de financement.
      </Typography>
    );
  }

  const isBalanced = Math.abs(financing.ecart) < ROUNDING_TOLERANCE_EUR;
  const isAboveCapacity =
    capaciteMax > 0 && financing.montantEmprunte > capaciteMax;

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 0.5 }}>
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", md: "repeat(2, minmax(0, 1fr))" },
          columnGap: 4,
          rowGap: 1,
        }}
      >
        <Box sx={{ display: "flex", flexDirection: "column", gap: 0.5 }}>
          <Typography variant="caption" sx={{ color: "text.secondary" }}>
            Coût du projet
          </Typography>
          <PlanRow label="Prix du bien" value={valeurBien} />
          <PlanRow
            label={`Frais de notaire (${formatPercent(financing.tauxNotaire)} %)`}
            value={financing.fraisNotaire}
          />
          <PlanRow
            label={`Frais de garantie (${formatPercent(financing.tauxGarantie)} %)`}
            value={financing.fraisGarantie}
          />
          <PlanRow label="Total" value={financing.coutProjet} bold />
        </Box>

        <Box sx={{ display: "flex", flexDirection: "column", gap: 0.5 }}>
          <Typography variant="caption" sx={{ color: "text.secondary" }}>
            Financement
          </Typography>
          <PlanRow label="Apport" value={financing.apport} />
          <PlanRow
            label={financing.isMontantSaisi ? "Prêt" : "Prêt nécessaire"}
            value={financing.montantEmprunte}
          />
          <PlanRow label="Total" value={financing.financement} bold />
        </Box>
      </Box>

      <Box sx={{ mt: 1, display: "flex", flexDirection: "column", gap: 1 }}>
        {isBalanced ? (
          <Alert severity="success" sx={{ py: 0 }}>
            Plan équilibré
          </Alert>
        ) : financing.ecart < 0 ? (
          <Alert severity="error" sx={{ py: 0 }}>
            Il manque {formatEuros(-financing.ecart)} pour financer le projet.
          </Alert>
        ) : (
          <Alert severity="info" sx={{ py: 0 }}>
            Excédent de {formatEuros(financing.ecart)} : le prêt peut baisser.
          </Alert>
        )}
        {isAboveCapacity && (
          <Alert severity="warning" sx={{ py: 0 }}>
            Le prêt dépasse votre capacité d&apos;emprunt (
            {formatEuros(capaciteMax)}).
          </Alert>
        )}
      </Box>

      <Box
        sx={{
          mt: 1,
          display: "flex",
          justifyContent: "space-between",
          color: "text.secondary",
        }}
      >
        <Typography variant="caption">
          {PROJECT_LABELS.loanToValue} :{" "}
          {financing.loanToValue !== null
            ? `${formatAmount(financing.loanToValue, 1)} %`
            : EMPTY_VALUE}
        </Typography>
        {capaciteMax > 0 && (
          <Typography variant="caption">
            Capacité d&apos;emprunt : {formatEuros(capaciteMax)}
          </Typography>
        )}
      </Box>
    </Box>
  );
}

function Project({
  project,
  loan,
  loanMetrics,
  settings,
  salaryMetrics,
  onFieldChange,
}) {
  // Curseurs du simulateur : null = suit les conditions du dessus.
  // Non sauvegardés dans le scénario (c'est un bac à sable).
  const [simulation, setSimulation] = useState({
    rate: null,
    insurance: null,
    rabais: 0,
  });
  const { hasParking, valeurBien, prixM2, prixM2HorsParking } =
    calculateProjectMetrics(project);
  const inputs = resolveProjectInputs({
    project,
    loan,
    salaryMetrics,
    settings,
  });
  const dureePret = inputs.dureePret.value;

  const financingInput = {
    valeurBien,
    apport: inputs.apport.value,
    isNeuf: inputs.isNeuf.value,
    tauxFraisGarantiePercent: inputs.tauxFraisGarantie.value,
    montantEmprunteSaisi: parsePositiveAmount(project?.montantEmprunte) || null,
    settings,
  };
  const financing = calculateProjectFinancing(financingInput);
  const montantEmprunte = financing.montantEmprunte;
  const hasLoan = montantEmprunte > 0;
  const revenuNetBancaire = inputs.revenuNetBancaire.value;

  const variants = [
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
      revenuNetBancaire,
    );
    return {
      ...variant,
      summary: {
        ...summary,
        // Coût du crédit : intérêts + assurance + garantie.
        totalCreditCost: summary.totalLoanCost + financing.fraisGarantie,
      },
    };
  });

  const [goodVariant, currentVariant, badVariant] = variants;
  const negotiation = calculateNegotiationGains({
    financingInput,
    montantEmprunte,
    dureePret,
    current: currentVariant,
    good: goodVariant,
    bad: badVariant,
  });

  const seuilEndettement = Number(
    settings?.tauxEndettement ?? DEFAULT_FACTORY_SETTINGS.tauxEndettement,
  );
  const seuilEndettementPercent =
    seuilEndettement <= 1 ? seuilEndettement * 100 : seuilEndettement;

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

  function updateDureePret(value) {
    const nextValue = Array.isArray(value) ? value[0] : value;
    onFieldChange("dureePret", nextValue);
  }

  const rateFieldProps = { onFieldChange, compact: true, sx: { minWidth: 0 } };

  const bienSection = (
    <FieldsetSection title={PROJECT_LABELS.sectionBien}>
      <TextField
        label={PROJECT_LABELS.fieldValeurBien}
        type="number"
        value={project?.valeurBien ?? ""}
        onChange={(event) => onFieldChange("valeurBien", event.target.value)}
        size="small"
        slotProps={{
          htmlInput: {
            min: PROJECT_NUMERIC_BOUNDS.min,
            step: PROJECT_NUMERIC_BOUNDS.stepCurrency,
          },
        }}
        sx={{ mb: 2, width: "100%" }}
      />

      <TextField
        label={PROJECT_LABELS.fieldSurface}
        type="number"
        value={project?.surface ?? ""}
        onChange={(event) => onFieldChange("surface", event.target.value)}
        size="small"
        slotProps={{
          htmlInput: {
            min: PROJECT_NUMERIC_BOUNDS.min,
            step: PROJECT_NUMERIC_BOUNDS.stepSurface,
          },
        }}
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
          sx={{ m: 0, minWidth: 160 }}
        />

        <TextField
          label={PROJECT_LABELS.fieldValeurParking}
          type="number"
          value={project?.valeurParking ?? ""}
          onChange={(event) =>
            onFieldChange("valeurParking", event.target.value)
          }
          disabled={!hasParking}
          size="small"
          slotProps={{
            htmlInput: {
              min: PROJECT_NUMERIC_BOUNDS.min,
              step: PROJECT_NUMERIC_BOUNDS.stepCurrency,
            },
          }}
          sx={{ width: "100%" }}
        />
      </Box>

      <FormControlLabel
        control={
          <Switch
            checked={inputs.isNeuf.value}
            onChange={(event) => onFieldChange("isNeuf", event.target.checked)}
            color="primary"
          />
        }
        label={`${inputs.isNeuf.value ? "Logement neuf" : "Logement ancien"} (notaire ${formatPercent(financing.tauxNotaire)} %)`}
        sx={{ m: 0 }}
      />
      {inputs.isNeuf.isInherited && (
        <Typography
          variant="caption"
          sx={{ color: "text.secondary", display: "block" }}
        >
          Repris : {SOURCE_CAPACITE}
        </Typography>
      )}
      <PrixM2Highlight
        prixM2={prixM2}
        prixM2HorsParking={hasParking ? prixM2HorsParking : 0}
      />
    </FieldsetSection>
  );
  const financementSection = (
    <FieldsetSection title="Financement">
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
          gap: 1.5,
        }}
      >
        <InheritedField
          label="Apport (€)"
          field="apport"
          ownValue={project?.apport}
          resolved={inputs.apport}
          source={SOURCE_CAPACITE}
          formatInherited={(value) => formatAmount(value, 0)}
          step={PROJECT_NUMERIC_BOUNDS.stepCurrency}
          onFieldChange={onFieldChange}
        />
        <InheritedField
          label="Frais de garantie (%)"
          field="tauxFraisGarantie"
          ownValue={project?.tauxFraisGarantie}
          resolved={inputs.tauxFraisGarantie}
          source={SOURCE_CAPACITE}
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
          formatInherited={(value) => formatAmount(value, 0)}
          step={PROJECT_NUMERIC_BOUNDS.stepCurrency}
          onFieldChange={onFieldChange}
          sx={{ gridColumn: { md: "1 / -1" } }}
        />
      </Box>
    </FieldsetSection>
  );
  const revenuField = (
    <InheritedField
      label={PROJECT_LABELS.fieldRevenuNetBancaire}
      field="revenuNetBancaire"
      ownValue={project?.revenuNetBancaire}
      resolved={inputs.revenuNetBancaire}
      source={SOURCE_CAPACITE}
      formatInherited={(value) => formatAmount(value, 0)}
      step={PROJECT_NUMERIC_BOUNDS.stepCurrency}
      onFieldChange={onFieldChange}
      sx={{ width: "100%" }}
    />
  );
  const pretFields = (
    <>
      <Typography gutterBottom sx={{ fontSize: "0.875rem" }}>
        {PROJECT_LABELS.fieldDureePret} : {dureePret}
        {inputs.dureePret.isInherited && (
          <Box
            component="span"
            sx={{ color: "text.secondary", fontSize: "0.75rem", ml: 1 }}
          >
            (repris : {SOURCE_CAPACITE})
          </Box>
        )}
      </Typography>
      <Slider
        value={dureePret}
        min={settings.dureeMinAnnees}
        max={settings.dureeMaxAnnees}
        step={1}
        onChange={(_, value) => updateDureePret(value)}
        valueLabelDisplay="auto"
        sx={{ mb: 3 }}
      />

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", md: "1fr 1fr 1fr" },
          gap: 1.5,
          mb: 2,
        }}
      >
        <InheritedField
          label={PROJECT_LABELS.fieldBonTauxAnnuelPret}
          field="bonTauxAnnuelPret"
          ownValue={project?.bonTauxAnnuelPret}
          resolved={inputs.bonTauxAnnuelPret}
          source={SOURCE_MARCHE_SHORT}
          {...rateFieldProps}
        />
        <InheritedField
          label={PROJECT_LABELS.fieldTauxAnnuelPret}
          field="tauxAnnuelPret"
          ownValue={project?.tauxAnnuelPret}
          resolved={inputs.tauxAnnuelPret}
          source={
            inputs.tauxAnnuelPret.inheritedFrom === "marche"
              ? "Marché (moyen)"
              : SOURCE_CAPACITE
          }
          {...rateFieldProps}
        />
        <InheritedField
          label={PROJECT_LABELS.fieldMauvaisTauxAnnuelPret}
          field="mauvaisTauxAnnuelPret"
          ownValue={project?.mauvaisTauxAnnuelPret}
          resolved={inputs.mauvaisTauxAnnuelPret}
          source={SOURCE_MARCHE_SHORT}
          {...rateFieldProps}
        />
      </Box>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", md: "1fr 1fr 1fr" },
          gap: 1.5,
        }}
      >
        <InheritedField
          label={PROJECT_LABELS.fieldBonTauxAssurancePret}
          field="bonTauxAssurancePret"
          ownValue={project?.bonTauxAssurancePret}
          resolved={inputs.bonTauxAssurancePret}
          source={SOURCE_MARCHE_SHORT}
          {...rateFieldProps}
        />
        <InheritedField
          label={PROJECT_LABELS.fieldTauxAssurancePret}
          field="tauxAssurancePret"
          ownValue={project?.tauxAssurancePret}
          resolved={inputs.tauxAssurancePret}
          source={SOURCE_CAPACITE}
          {...rateFieldProps}
        />
        <InheritedField
          label={PROJECT_LABELS.fieldMauvaisTauxAssurancePret}
          field="mauvaisTauxAssurancePret"
          ownValue={project?.mauvaisTauxAssurancePret}
          resolved={inputs.mauvaisTauxAssurancePret}
          source={SOURCE_MARCHE_SHORT}
          {...rateFieldProps}
        />
      </Box>

      <Typography
        variant="caption"
        sx={{ color: "text.secondary", display: "block", mt: 1 }}
      >
        Case vide : valeur reprise de Capacité ou des taux du marché (
        {MARKET_RATES_DATE}). Videz une case pour revenir à cette valeur.
      </Typography>

      {(!ratesOrdered || !insuranceOrdered) && (
        <Alert severity="warning" sx={{ mt: 2, py: 0 }}>
          Les {!ratesOrdered ? "taux" : "taux d'assurance"} ne sont pas dans
          l&apos;ordre : on attend Bon ≤ Actuel ≤ Mauvais.
        </Alert>
      )}
    </>
  );
  // Saisies en haut (Bien, Financement, Revenu, puis Prêt), résultats en
  // dessous (plan de financement, comparatif des conditions).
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
            gridTemplateColumns: {
              xs: "1fr",
              md: "repeat(2, minmax(0, 1fr))",
              lg: "minmax(0, 1.2fr) minmax(0, 1.2fr) minmax(0, 1fr)",
            },
            gap: 2,
            alignItems: "stretch",
          }}
        >
          {bienSection}
          {financementSection}
          <FieldsetSection title={PROJECT_LABELS.sectionRevenu}>
            {revenuField}
          </FieldsetSection>
        </Box>
        <FieldsetSection title={PROJECT_LABELS.sectionPret}>
          {pretFields}
        </FieldsetSection>
        <Paper sx={{ p: 1.5 }}>
          <Typography sx={getTileTitleSx()}>Plan de financement</Typography>
          <FinancingPlan
            financing={financing}
            valeurBien={valeurBien}
            capaciteMax={loanMetrics?.montantMax ?? 0}
          />
        </Paper>
        <Paper sx={{ p: 1.5 }}>
          <Typography sx={getTileTitleSx()}>
            Comparatif des conditions
          </Typography>
          <ScenarioComparison
            variants={variants}
            hasLoan={hasLoan}
            fraisGarantie={financing.fraisGarantie}
            seuilPercent={seuilEndettementPercent}
          />
        </Paper>
      </Box>

      <NegotiationSimulator
        financingInput={financingInput}
        montantEmprunte={montantEmprunte}
        fraisGarantieRatio={financing.tauxGarantie}
        dureePret={dureePret}
        revenu={revenuNetBancaire}
        variants={variants}
        simulation={simulation}
        onSimulationChange={setSimulation}
        negotiation={negotiation}
      />
    </Box>
  );
}

export default Project;
