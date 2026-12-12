import { Box, Button, Paper, Slider, Typography } from "@mui/material";
import {
  BarPlot,
  ChartsAxisHighlight,
  ChartsDataProvider,
  ChartsLegend,
  ChartsSurface,
  ChartsTooltip,
  ChartsWrapper,
  ChartsXAxis,
  ChartsYAxis,
  LineChart,
  LinePlot,
} from "@mui/x-charts";
import {
  buildAmortizationSeries,
  buildRemainingBalanceSeries,
  formatAmount,
  getMaxRabais,
  getNegotiationRateBounds,
  simulateNegotiation,
} from "../../utils/calculations";
import { NEGOTIATION_SIMULATOR, PROJECT_LABELS } from "../../constants/project";
import { BRAND_COLORS } from "../../themeTokens";
import {
  EMPTY_VALUE,
  formatEuros,
  formatSignedEuros,
  getGainColor,
} from "./format";
import NegotiationQuickFacts from "./NegotiationQuickFacts";
import SectionBanner from "./SectionBanner";

// Courbe « avant négociation » en gris, pour la distinguer de la négociée.
const BEFORE_LINE_COLOR = "#9e9e9e";
// Les courbes « avant » sont en pointillés sur les deux graphes.
const BEFORE_SERIES_ID = "before";
const DASHED_BEFORE_SX = {
  [`& path[data-series="${BEFORE_SERIES_ID}"]`]: { strokeDasharray: "6 4" },
};
const TITLE_SX = { fontSize: "0.875rem", fontWeight: 600, mb: 0.75 };

function clamp(value, { min, max }) {
  return Math.min(max, Math.max(min, value));
}

// Repères Bon / Actuel / Mauvais sous un curseur ; deux repères sur la même
// valeur sont fusionnés pour que les libellés ne se chevauchent pas.
function buildMarks({ good, current, bad }) {
  const marks = [];
  [
    [good, "Bon"],
    [current, "Actuel"],
    [bad, "Mauvais"],
  ].forEach(([value, label]) => {
    const existing = marks.find((mark) => mark.value === value);
    if (existing) {
      existing.label = `${existing.label} / ${label}`;
    } else {
      marks.push({ value, label });
    }
  });
  return marks;
}

function SliderBlock({ label, value, detail, children }) {
  return (
    <Box sx={{ minWidth: 0, px: 1 }}>
      <Typography variant="body2" sx={{ fontWeight: 600 }}>
        {label}
      </Typography>
      <Typography component="div" sx={{ fontSize: "1.25rem", fontWeight: 700 }}>
        {value}
      </Typography>
      {children}
      {detail && (
        <Typography variant="caption" sx={{ color: "text.secondary" }}>
          {detail}
        </Typography>
      )}
    </Box>
  );
}

function ComparisonRow({ label, before, after, delta, deltaColor }) {
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: "minmax(0, 1.2fr) repeat(3, minmax(0, 1fr))",
        columnGap: 1.5,
        py: 0.5,
        borderTop: "1px solid",
        borderColor: "divider",
        alignItems: "baseline",
      }}
    >
      <Typography variant="body2">{label}</Typography>
      <Typography
        variant="body2"
        sx={{ color: "text.secondary", textAlign: "right" }}
      >
        {before}
      </Typography>
      <Typography variant="body2" sx={{ fontWeight: 700, textAlign: "right" }}>
        {after}
      </Typography>
      <Typography
        variant="body2"
        sx={{ fontWeight: 600, textAlign: "right", color: deltaColor }}
      >
        {delta}
      </Typography>
    </Box>
  );
}

// Axe des graphes en milliers : « 250 k€ » au lieu de « 250,000 » tronqué.
function formatThousands(value) {
  return `${formatAmount(value / 1000, 0)} k€`;
}

function formatSignedPoints(value) {
  const rounded = Math.round(value * 10) / 10;
  if (rounded === 0) {
    return "0 pt";
  }
  return `${rounded < 0 ? "−" : "+"} ${formatAmount(Math.abs(rounded), 1)} pt`;
}

function formatRatio(value) {
  return value === null ? EMPTY_VALUE : `${formatAmount(value, 1)} %`;
}

function NegotiationBlock({ children }) {
  return (
    <Box sx={{ display: "flex", flexDirection: "column", mt: 3 }}>
      <SectionBanner>{PROJECT_LABELS.negotiationBanner}</SectionBanner>
      {children}
    </Box>
  );
}

function NegotiationSimulator({
  financingInput,
  montantEmprunte,
  fraisGarantieRatio,
  dureePret,
  revenu,
  variants,
  simulation,
  onSimulationChange,
  negotiation,
}) {
  const [good, current, bad] = variants;
  const valeurBien = financingInput.valeurBien;

  const rateLevels = { good: good.rate, current: current.rate, bad: bad.rate };
  const insuranceLevels = {
    good: good.insurance,
    current: current.insurance,
    bad: bad.insurance,
  };
  const rateBounds = getNegotiationRateBounds(rateLevels);
  const insuranceBounds = getNegotiationRateBounds(insuranceLevels);
  const maxRabais = getMaxRabais(valeurBien);

  // Tant que le curseur n'a pas bougé (null), il suit la partie du dessus.
  const negotiated = {
    rate: clamp(simulation.rate ?? current.rate, rateBounds),
    insurance: clamp(
      simulation.insurance ?? current.insurance,
      insuranceBounds,
    ),
    rabais: clamp(simulation.rabais ?? 0, { min: 0, max: maxRabais }),
  };
  const isTouched =
    simulation.rate !== null ||
    simulation.insurance !== null ||
    negotiated.rabais > 0;

  const result = simulateNegotiation({
    financingInput,
    montantEmprunte,
    fraisGarantieRatio,
    dureePret,
    revenu,
    current: { rate: current.rate, insurance: current.insurance },
    negotiated,
  });

  function update(field, value) {
    onSimulationChange({ ...simulation, [field]: value });
  }

  const resetButton = isTouched && (
    <Box sx={{ display: "flex", justifyContent: "flex-end", mb: -1 }}>
      <Button
        size="small"
        onClick={() =>
          onSimulationChange({ rate: null, insurance: null, rabais: 0 })
        }
      >
        Revenir aux conditions du dessus
      </Button>
    </Box>
  );

  if (!result) {
    return (
      <NegotiationBlock>
        <Paper sx={{ width: { xs: "100%", md: "90%" }, mx: "auto", p: 2 }}>
          <Typography variant="body2" sx={{ color: "text.secondary" }}>
            Renseignez la valeur du bien (ou un montant emprunté) pour simuler
            une négociation.
          </Typography>
        </Paper>
      </NegotiationBlock>
    );
  }

  const { before, after, gains } = result;

  const amortizationSeries = buildAmortizationSeries(
    after.montantEmprunte,
    dureePret,
    negotiated.rate,
    negotiated.insurance,
  );
  const amortizationBefore = buildAmortizationSeries(
    before.montantEmprunte,
    dureePret,
    current.rate,
    current.insurance,
  );
  // Barres = conditions négociées ; ligne pointillée = total annuel avant.
  const amortizationDataset = amortizationSeries.map((year, index) => {
    const yearBefore = amortizationBefore[index];
    return {
      ...year,
      totalBefore: yearBefore
        ? yearBefore.principal + yearBefore.interest + yearBefore.insurance
        : 0,
    };
  });
  const balanceBefore = buildRemainingBalanceSeries(
    before.montantEmprunte,
    amortizationBefore,
  );
  const balanceAfter = buildRemainingBalanceSeries(
    after.montantEmprunte,
    amortizationSeries,
  );
  const balanceSeries = balanceBefore.map((point, index) => ({
    year: point.year,
    before: point.balance,
    after: balanceAfter[index]?.balance ?? 0,
  }));

  return (
    <NegotiationBlock>
      <Paper
        sx={{
          width: { xs: "100%", md: "90%" },
          mx: "auto",
          p: 2,
          display: "flex",
          flexDirection: "column",
          gap: 2,
        }}
      >
        <Box>
          <Typography sx={TITLE_SX}>Repères rapides</Typography>
          <NegotiationQuickFacts
            negotiation={negotiation}
            dureePret={dureePret}
            goodVariant={good}
            badVariant={bad}
          />
        </Box>

        {resetButton}

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", md: "repeat(3, minmax(0, 1fr))" },
            gap: 3,
          }}
        >
          <SliderBlock
            label="Rabais sur le prix"
            value={
              <>
                {formatEuros(negotiated.rabais)}{" "}
                <Box
                  component="span"
                  sx={{
                    fontSize: "0.8rem",
                    fontWeight: 400,
                    color: "text.secondary",
                  }}
                >
                  ({formatAmount(result.rabaisPercent, 1)} %)
                </Box>
              </>
            }
            detail={`Prix négocié : ${formatEuros(after.prix)} (affiché ${formatEuros(before.prix)})`}
          >
            <Slider
              aria-label="Rabais sur le prix"
              value={negotiated.rabais}
              min={0}
              max={maxRabais}
              step={NEGOTIATION_SIMULATOR.rabaisStep}
              disabled={maxRabais === 0}
              onChange={(_, value) => update("rabais", value)}
              valueLabelDisplay="auto"
              valueLabelFormat={(value) => formatEuros(value)}
            />
          </SliderBlock>

          <SliderBlock
            label="Taux obtenu"
            value={`${formatAmount(negotiated.rate, 2)} %`}
          >
            <Slider
              aria-label="Taux obtenu"
              value={negotiated.rate}
              min={rateBounds.min}
              max={rateBounds.max}
              step={NEGOTIATION_SIMULATOR.rateStep}
              marks={buildMarks(rateLevels)}
              onChange={(_, value) => update("rate", value)}
              valueLabelDisplay="auto"
              valueLabelFormat={(value) => `${formatAmount(value, 2)} %`}
              sx={{ "& .MuiSlider-markLabel": { fontSize: "0.7rem" } }}
            />
          </SliderBlock>

          <SliderBlock
            label="Assurance obtenue"
            value={`${formatAmount(negotiated.insurance, 2)} %`}
          >
            <Slider
              aria-label="Assurance obtenue"
              value={negotiated.insurance}
              min={insuranceBounds.min}
              max={insuranceBounds.max}
              step={NEGOTIATION_SIMULATOR.rateStep}
              marks={buildMarks(insuranceLevels)}
              onChange={(_, value) => update("insurance", value)}
              valueLabelDisplay="auto"
              valueLabelFormat={(value) => `${formatAmount(value, 2)} %`}
              sx={{ "& .MuiSlider-markLabel": { fontSize: "0.7rem" } }}
            />
          </SliderBlock>
        </Box>

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              md: "minmax(0, 2fr) minmax(0, 1fr)",
            },
            gap: 3,
            alignItems: "start",
          }}
        >
          <Box>
            <ComparisonRow
              label=""
              before="Avant"
              after="Négocié"
              delta="Écart"
            />
            <ComparisonRow
              label="Prix du bien"
              before={formatEuros(before.prix)}
              after={formatEuros(after.prix)}
              delta={formatSignedEuros(after.prix - before.prix)}
              deltaColor={getGainColor(after.prix - before.prix)}
            />
            <ComparisonRow
              label="Montant emprunté"
              before={formatEuros(before.montantEmprunte)}
              after={formatEuros(after.montantEmprunte)}
              delta={formatSignedEuros(
                after.montantEmprunte - before.montantEmprunte,
              )}
              deltaColor={getGainColor(
                after.montantEmprunte - before.montantEmprunte,
              )}
            />
            <ComparisonRow
              label="Mensualité (assurance comprise)"
              before={formatEuros(before.monthlyTotal)}
              after={formatEuros(after.monthlyTotal)}
              delta={formatSignedEuros(
                after.monthlyTotal - before.monthlyTotal,
              )}
              deltaColor={getGainColor(
                after.monthlyTotal - before.monthlyTotal,
              )}
            />
            <ComparisonRow
              label="Coût du crédit"
              before={formatEuros(before.creditCost)}
              after={formatEuros(after.creditCost)}
              delta={formatSignedEuros(after.creditCost - before.creditCost)}
              deltaColor={getGainColor(after.creditCost - before.creditCost)}
            />
            <ComparisonRow
              label="Taux d'endettement"
              before={formatRatio(before.debtRatio)}
              after={formatRatio(after.debtRatio)}
              delta={
                before.debtRatio === null
                  ? EMPTY_VALUE
                  : formatSignedPoints(after.debtRatio - before.debtRatio)
              }
              deltaColor={
                before.debtRatio === null
                  ? "text.secondary"
                  : getGainColor((after.debtRatio - before.debtRatio) * 10)
              }
            />
          </Box>

          <Box
            sx={{
              border: "1px solid",
              borderColor: "divider",
              borderRadius: 2,
              p: 1.5,
            }}
          >
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              Gain cumulé sur {dureePret} ans
            </Typography>
            <Typography
              sx={{
                fontSize: "1.75rem",
                fontWeight: 700,
                color: getGainColor(gains.total),
              }}
            >
              {formatSignedEuros(gains.total)}
            </Typography>
            <Typography
              variant="caption"
              sx={{ color: "text.secondary", display: "block", mb: 1 }}
            >
              Ce que vous payez en plus ou en moins au total (capital, intérêts,
              assurance), apport inchangé.
            </Typography>
            {[
              ["Prix", gains.price],
              ["Taux", gains.rate],
              ["Assurance", gains.insurance],
            ].map(([label, value]) => (
              <Box
                key={label}
                sx={{ display: "flex", justifyContent: "space-between" }}
              >
                <Typography variant="body2">
                  dont {label.toLowerCase()}
                </Typography>
                <Typography
                  variant="body2"
                  sx={{ fontWeight: 600, color: getGainColor(value) }}
                >
                  {formatSignedEuros(value)}
                </Typography>
              </Box>
            ))}
          </Box>
        </Box>

        <Box>
          <Typography sx={TITLE_SX}>
            Tableau d&apos;amortissement (conditions négociées)
          </Typography>
          <ChartsDataProvider
            height={320}
            dataset={amortizationDataset}
            xAxis={[{ scaleType: "band", dataKey: "year", label: "Année" }]}
            yAxis={[
              { label: "Montant", valueFormatter: formatThousands, width: 72 },
            ]}
            series={[
              {
                type: "bar",
                dataKey: "principal",
                label: "Capital remboursé",
                stack: "amortization",
                color: BRAND_COLORS.primary,
              },
              {
                type: "bar",
                dataKey: "interest",
                label: "Intérêts",
                stack: "amortization",
                color: BRAND_COLORS.secondary,
              },
              {
                type: "bar",
                dataKey: "insurance",
                label: "Assurance",
                stack: "amortization",
                color: BRAND_COLORS.warningStrong,
              },
              {
                type: "line",
                id: BEFORE_SERIES_ID,
                dataKey: "totalBefore",
                label: "Avant négociation (total annuel)",
                color: BEFORE_LINE_COLOR,
                curve: "linear",
              },
            ]}
            margin={{ left: 70, right: 20, top: 20, bottom: 40 }}
          >
            <ChartsWrapper
              legendPosition={{ vertical: "top", horizontal: "end" }}
              sx={DASHED_BEFORE_SX}
            >
              <ChartsLegend />
              <ChartsSurface>
                <BarPlot />
                <LinePlot />
                <ChartsAxisHighlight x="band" />
                <ChartsXAxis />
                <ChartsYAxis />
              </ChartsSurface>
              <ChartsTooltip />
            </ChartsWrapper>
          </ChartsDataProvider>
        </Box>

        <Box>
          <Typography sx={TITLE_SX}>Capital restant dû</Typography>
          <LineChart
            height={280}
            dataset={balanceSeries}
            xAxis={[
              {
                scaleType: "point",
                dataKey: "year",
                label: "Fin d'année (0 = jour du prêt)",
              },
            ]}
            yAxis={[
              {
                label: "Capital restant",
                valueFormatter: formatThousands,
                width: 72,
              },
            ]}
            series={[
              {
                id: BEFORE_SERIES_ID,
                dataKey: "before",
                label: "Avant négociation",
                color: BEFORE_LINE_COLOR,
                showMark: false,
                curve: "linear",
              },
              {
                dataKey: "after",
                label: "Négocié",
                color: BRAND_COLORS.accent,
                showMark: true,
                curve: "linear",
              },
            ]}
            margin={{ left: 70, right: 20, top: 20, bottom: 40 }}
            slotProps={{
              legend: { position: { vertical: "top", horizontal: "right" } },
            }}
            sx={DASHED_BEFORE_SX}
          />
        </Box>
      </Paper>
    </NegotiationBlock>
  );
}

export default NegotiationSimulator;
