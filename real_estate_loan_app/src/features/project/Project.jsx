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
import { BarChart, LineChart } from "@mui/x-charts";
import {
  buildAmortizationSeries,
  buildRemainingBalanceSeries,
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
import { BRAND_COLORS, BRAND_GRADIENTS } from "../../themeTokens";

const EMPTY_VALUE = "—";
const SOURCE_CAPACITE = "Capacité";
const SOURCE_MARCHE = `Marché (${MARKET_RATES_DATE})`;

function getVariantTileSx(key) {
  if (key === "current") {
    return null;
  }

  return {
    opacity: 0.72,
    transform: { md: "scale(0.96)" },
    transformOrigin: "top center",
  };
}

function getVariantValueSx(key, extraSx = {}) {
  if (key === "current") {
    return { fontWeight: 700, ...extraSx };
  }

  return {
    fontWeight: 600,
    color: "text.secondary",
    ...extraSx,
  };
}

function getTileTitleSx() {
  return {
    fontSize: "0.875rem",
    fontWeight: 600,
    mb: 0.75,
  };
}

function getMetricLabelSx(isVisible) {
  return {
    color: "text.secondary",
    display: "block",
    mb: 0.25,
    visibility: isVisible ? "visible" : "hidden",
  };
}

function formatEuros(value) {
  return `${formatAmount(value, 0)} €`;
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
  sx,
}) {
  const inheritedText = formatInherited(resolved.value);
  return (
    <TextField
      label={label}
      type="number"
      value={ownValue ?? ""}
      placeholder={inheritedText}
      onChange={(event) => onFieldChange(field, event.target.value)}
      size="small"
      helperText={
        resolved.isInherited
          ? `Repris : ${source}`
          : `Videz pour reprendre ${source}`
      }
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

      <Typography variant="caption" sx={{ color: "text.secondary", mt: 1 }}>
        Financement
      </Typography>
      <PlanRow label="Apport" value={financing.apport} />
      <PlanRow
        label={financing.isMontantSaisi ? "Prêt" : "Prêt nécessaire"}
        value={financing.montantEmprunte}
      />
      <PlanRow label="Total" value={financing.financement} bold />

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

// Écart en euros, signé : « − » = on paie moins (vert), « + » = plus (rouge).
function formatSignedEuros(value) {
  const rounded = Math.round(value);
  if (rounded === 0) {
    return "0 €";
  }
  return `${rounded < 0 ? "−" : "+"} ${formatAmount(Math.abs(rounded), 0)} €`;
}

function getGainColor(value) {
  const rounded = Math.round(value);
  if (rounded === 0) {
    return "text.secondary";
  }
  return rounded < 0 ? "success.main" : "error.main";
}

function NegotiationLine({ label, detail, effect, extra }) {
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: { xs: "1fr", sm: "minmax(0, 1fr) auto" },
        columnGap: 2,
        alignItems: "baseline",
        py: 0.75,
        borderTop: "1px solid",
        borderColor: "divider",
        "&:first-of-type": { borderTop: "none", pt: 0 },
      }}
    >
      <Box>
        <Typography variant="body2">{label}</Typography>
        {detail && (
          <Typography variant="caption" sx={{ color: "text.secondary" }}>
            {detail}
          </Typography>
        )}
      </Box>
      <Box sx={{ textAlign: { sm: "right" } }}>
        <Typography
          variant="body2"
          sx={{ fontWeight: 700, color: getGainColor(effect.total) }}
        >
          {formatSignedEuros(effect.total)} au total
        </Typography>
        <Typography variant="caption" sx={{ color: "text.secondary" }}>
          {formatSignedEuros(effect.monthly)} / mois
          {extra ? ` · ${extra}` : ""}
        </Typography>
      </Box>
    </Box>
  );
}

function NegotiationTile({ negotiation, dureePret, goodVariant, badVariant }) {
  if (!negotiation) {
    return (
      <Typography variant="body2" sx={{ color: "text.secondary" }}>
        {EMPTY_VALUE}
      </Typography>
    );
  }

  const conditions = (variant) =>
    `Taux ${formatAmount(variant.rate, 2)} % · assurance ${formatAmount(variant.insurance, 2)} %`;
  const { price } = negotiation;

  return (
    <Box>
      <Typography
        variant="caption"
        sx={{ color: "text.secondary", display: "block", mb: 1 }}
      >
        Par rapport à vos conditions actuelles, sur {dureePret} ans.
      </Typography>
      <NegotiationLine
        label="Obtenir les bonnes conditions"
        detail={conditions(goodVariant)}
        effect={negotiation.good}
      />
      <NegotiationLine
        label="Subir les mauvaises conditions"
        detail={conditions(badVariant)}
        effect={negotiation.bad}
      />
      <NegotiationLine
        label={`Chaque ${formatAmount(negotiation.lowerRate.step, 1)} point de taux en moins`}
        effect={negotiation.lowerRate}
      />
      {price && (
        <NegotiationLine
          label={`Chaque ${formatAmount(price.rabais, 0)} € de rabais sur le prix`}
          detail={`Prêt réduit de ${formatAmount(price.pretEnMoins, 0)} € (dont ${formatAmount(price.notaireEnMoins, 0)} € de notaire)`}
          effect={price}
        />
      )}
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
    montantEmprunteSaisi:
      parsePositiveAmount(project?.montantEmprunte) || null,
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

  const amortizationSeries = buildAmortizationSeries(
    montantEmprunte,
    dureePret,
    inputs.tauxAnnuelPret.value,
    inputs.tauxAssurancePret.value,
  );
  const remainingBalanceSeries = buildRemainingBalanceSeries(
    montantEmprunte,
    amortizationSeries,
  );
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

  function getDebtRatioColor(debtRatio) {
    if (debtRatio === null) {
      return "text.secondary";
    }

    return debtRatio <= seuilEndettementPercent ? "success.main" : "error.main";
  }

  function updateDureePret(value) {
    const nextValue = Array.isArray(value) ? value[0] : value;
    onFieldChange("dureePret", nextValue);
  }

  function showIfLoan(value) {
    return hasLoan ? `${formatAmount(value)} €` : EMPTY_VALUE;
  }

  const rateFieldProps = { onFieldChange, sx: { minWidth: 0 } };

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
      <Box
        sx={{
          width: { xs: "95%", md: "90%" },
          background: BRAND_GRADIENTS.sectionBanner,
          color: "#fff",
          py: 1,
          px: 2,
          borderRadius: 1,
          mb: 1,
          textAlign: "center",
          fontWeight: "bold",
          fontSize: "1.2rem",
          letterSpacing: 1,
          mx: "auto",
        }}
      >
        {PROJECT_LABELS.banner}
      </Box>
      <Box
        sx={{
          display: "flex",
          flexDirection: { xs: "column", md: "row" },
          gap: 3,
          width: { xs: "100%", md: "90%" },
          mx: "auto",
        }}
      >
        <Box
          sx={{
            display: "flex",
            flexDirection: "column",
            gap: 1,
            flex: 1,
          }}
        >
          <FieldsetSection title={PROJECT_LABELS.sectionBien}>
            <TextField
              label={PROJECT_LABELS.fieldValeurBien}
              type="number"
              value={project?.valeurBien ?? ""}
              onChange={(event) =>
                onFieldChange("valeurBien", event.target.value)
              }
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
                  onChange={(event) =>
                    onFieldChange("isNeuf", event.target.checked)
                  }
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
          </FieldsetSection>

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

          <FieldsetSection title={PROJECT_LABELS.sectionRevenu}>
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
          </FieldsetSection>

          <FieldsetSection title={PROJECT_LABELS.sectionPret}>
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
                source={SOURCE_MARCHE}
                {...rateFieldProps}
              />
              <InheritedField
                label={PROJECT_LABELS.fieldTauxAnnuelPret}
                field="tauxAnnuelPret"
                ownValue={project?.tauxAnnuelPret}
                resolved={inputs.tauxAnnuelPret}
                source={
                  inputs.tauxAnnuelPret.inheritedFrom === "marche"
                    ? `Taux moyen ${SOURCE_MARCHE.toLowerCase()}`
                    : SOURCE_CAPACITE
                }
                {...rateFieldProps}
              />
              <InheritedField
                label={PROJECT_LABELS.fieldMauvaisTauxAnnuelPret}
                field="mauvaisTauxAnnuelPret"
                ownValue={project?.mauvaisTauxAnnuelPret}
                resolved={inputs.mauvaisTauxAnnuelPret}
                source={SOURCE_MARCHE}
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
                source={SOURCE_MARCHE}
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
                source={SOURCE_MARCHE}
                {...rateFieldProps}
              />
            </Box>

            {(!ratesOrdered || !insuranceOrdered) && (
              <Alert severity="warning" sx={{ mt: 2, py: 0 }}>
                Les {!ratesOrdered ? "taux" : "taux d'assurance"} ne sont pas
                dans l&apos;ordre : on attend Bon ≤ Actuel ≤ Mauvais.
              </Alert>
            )}
          </FieldsetSection>
        </Box>

        <Box
          sx={{
            display: "flex",
            flexDirection: "column",
            gap: 1,
            flex: 1,
          }}
        >
          <Paper sx={{ p: 1.5, mt: 0.5 }}>
            <Typography sx={getTileTitleSx()}>Plan de financement</Typography>
            <FinancingPlan
              financing={financing}
              valeurBien={valeurBien}
              capaciteMax={loanMetrics?.montantMax ?? 0}
            />
          </Paper>

          <Paper sx={{ p: 1.5 }}>
            <Typography sx={getTileTitleSx()}>
              Ce que la négociation change
            </Typography>
            <NegotiationTile
              negotiation={negotiation}
              dureePret={dureePret}
              goodVariant={goodVariant}
              badVariant={badVariant}
            />
          </Paper>

          <Paper sx={{ p: 1.5 }}>
            <Typography sx={getTileTitleSx()}>Prix au m²</Typography>
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              {prixM2 > 0
                ? `${formatAmount(prixM2, PROJECT_FORMAT.currencyDigits)} € / m²`
                : EMPTY_VALUE}
            </Typography>
            {hasParking && prixM2HorsParking > 0 ? (
              <Typography
                variant="body2"
                sx={{ color: "text.secondary", mb: 0.5 }}
              >
                {formatAmount(prixM2HorsParking, PROJECT_FORMAT.currencyDigits)}{" "}
                € hors parking
              </Typography>
            ) : null}
          </Paper>

          <Paper sx={{ p: 1.5 }}>
            <Typography sx={getTileTitleSx()}>
              {PROJECT_LABELS.monthlyPayment}
            </Typography>
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                gap: 1.5,
              }}
            >
              {variants.map((variant) => (
                <Box key={variant.key} sx={getVariantTileSx(variant.key)}>
                  <Typography
                    variant="caption"
                    sx={{ color: "text.secondary", display: "block" }}
                  >
                    {variant.label} · {formatAmount(variant.rate, 2)} %
                  </Typography>
                  <Typography variant="h6" sx={getVariantValueSx(variant.key)}>
                    {showIfLoan(variant.summary.monthlyTotal)}
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={getMetricLabelSx(variant.key === "current")}
                  >
                    Emprunt
                  </Typography>
                  <Typography
                    variant="body2"
                    sx={{ color: "text.secondary", mb: 0.5 }}
                  >
                    {showIfLoan(variant.summary.monthlyPayment)}
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={getMetricLabelSx(variant.key === "current")}
                  >
                    Assurance
                  </Typography>
                  <Typography variant="body2" sx={{ color: "text.secondary" }}>
                    {showIfLoan(variant.summary.monthlyInsurance)}
                  </Typography>
                </Box>
              ))}
            </Box>
          </Paper>

          <Paper sx={{ p: 1.5 }}>
            <Typography sx={getTileTitleSx()}>
              {PROJECT_LABELS.totalLoanCost}
            </Typography>
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                gap: 1.5,
              }}
            >
              {variants.map((variant) => (
                <Box key={variant.key} sx={getVariantTileSx(variant.key)}>
                  <Typography
                    variant="h6"
                    sx={getVariantValueSx(variant.key, { mb: 0.5 })}
                  >
                    {showIfLoan(variant.summary.totalCreditCost)}
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={getMetricLabelSx(variant.key === "current")}
                  >
                    Intérêts
                  </Typography>
                  <Typography
                    variant="body2"
                    sx={{ color: "text.secondary", mb: 0.5 }}
                  >
                    {showIfLoan(variant.summary.totalInterest)}
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={getMetricLabelSx(variant.key === "current")}
                  >
                    Assurance
                  </Typography>
                  <Typography
                    variant="body2"
                    sx={{ color: "text.secondary", mb: 0.5 }}
                  >
                    {showIfLoan(variant.summary.totalInsurance)}
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={getMetricLabelSx(variant.key === "current")}
                  >
                    Garantie
                  </Typography>
                  <Typography variant="body2" sx={{ color: "text.secondary" }}>
                    {showIfLoan(financing.fraisGarantie)}
                  </Typography>
                </Box>
              ))}
            </Box>
          </Paper>

          <Paper sx={{ p: 1.5 }}>
            <Typography sx={getTileTitleSx()}>
              {PROJECT_LABELS.debtRatio}
            </Typography>
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                gap: 1.5,
              }}
            >
              {variants.map((variant) => (
                <Box key={variant.key} sx={getVariantTileSx(variant.key)}>
                  <Typography
                    variant="h6"
                    sx={{
                      ...getVariantValueSx(variant.key),
                      color: getDebtRatioColor(
                        hasLoan ? variant.summary.debtRatio : null,
                      ),
                    }}
                  >
                    {hasLoan && variant.summary.debtRatio !== null
                      ? `${formatAmount(variant.summary.debtRatio, PROJECT_FORMAT.currencyDigits)} %`
                      : EMPTY_VALUE}
                  </Typography>
                </Box>
              ))}
            </Box>
            <Typography variant="caption" sx={{ color: "text.secondary" }}>
              Seuil : {formatAmount(seuilEndettementPercent, 0)} %
            </Typography>
          </Paper>
        </Box>
      </Box>

      <Paper
        sx={{
          width: { xs: "100%", md: "90%" },
          mx: "auto",
          p: 2,
        }}
      >
        <Typography sx={getTileTitleSx()}>
          Tableau d&apos;amortissement
        </Typography>

        {amortizationSeries.length > 0 ? (
          <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
            <BarChart
              height={320}
              dataset={amortizationSeries}
              xAxis={[
                {
                  scaleType: "band",
                  dataKey: "year",
                  label: "Année",
                },
              ]}
              yAxis={[
                {
                  label: "Montant (€)",
                },
              ]}
              series={[
                {
                  dataKey: "principal",
                  label: "Capital remboursé",
                  stack: "amortization",
                  color: BRAND_COLORS.primary,
                },
                {
                  dataKey: "interest",
                  label: "Intérêts",
                  stack: "amortization",
                  color: BRAND_COLORS.secondary,
                },
                {
                  dataKey: "insurance",
                  label: "Assurance",
                  stack: "amortization",
                  color: BRAND_COLORS.warningStrong,
                },
              ]}
              margin={{ left: 70, right: 20, top: 20, bottom: 40 }}
              slotProps={{
                legend: {
                  position: { vertical: "top", horizontal: "right" },
                },
              }}
            />

            <Box>
              <Typography sx={getTileTitleSx()}>Capital restant dû</Typography>
              <LineChart
                height={280}
                dataset={remainingBalanceSeries}
                xAxis={[
                  {
                    scaleType: "point",
                    dataKey: "year",
                    label: "Fin d'année (0 = jour du prêt)",
                  },
                ]}
                yAxis={[
                  {
                    label: "Capital restant (€)",
                  },
                ]}
                series={[
                  {
                    dataKey: "balance",
                    label: "Capital restant dû",
                    color: BRAND_COLORS.accent,
                    showMark: true,
                    curve: "linear",
                  },
                ]}
                margin={{ left: 70, right: 20, top: 20, bottom: 40 }}
                slotProps={{
                  legend: {
                    hidden: true,
                  },
                }}
              />
            </Box>
          </Box>
        ) : (
          <Typography variant="body2" sx={{ color: "text.secondary" }}>
            Renseigne la valeur du bien (ou un montant emprunté) pour afficher
            l&apos;amortissement.
          </Typography>
        )}
      </Paper>
    </Box>
  );
}

export default Project;
