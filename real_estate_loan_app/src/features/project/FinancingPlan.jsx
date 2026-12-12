import { Alert, Box, Paper, Typography } from "@mui/material";
import {
  formatAmount,
  formatPercent,
  ROUNDING_TOLERANCE_EUR,
} from "../../utils/calculations";
import { PROJECT_LABELS } from "../../constants/project";
import { EMPTY_VALUE, formatEuros } from "./format";

// Au-delà, le prêt finance plus que le prix du bien (frais compris).
const MAX_LOAN_TO_VALUE_PERCENT = 100;

const TITLE_SX = { fontSize: "0.875rem", fontWeight: 600, mb: 0.75 };
const COLUMN_SX = { display: "flex", flexDirection: "column", gap: 0.5 };

function PlanRow({ label, value, bold = false }) {
  const sx = { fontWeight: bold ? 700 : 400 };
  return (
    <Box sx={{ display: "flex", justifyContent: "space-between", gap: 1 }}>
      <Typography variant="body2" sx={sx}>
        {label}
      </Typography>
      <Typography variant="body2" sx={sx}>
        {formatEuros(value)}
      </Typography>
    </Box>
  );
}

function BalanceAlert({ ecart }) {
  if (Math.abs(ecart) < ROUNDING_TOLERANCE_EUR) {
    return (
      <Alert severity="success" sx={{ py: 0 }}>
        Plan équilibré
      </Alert>
    );
  }
  if (ecart < 0) {
    return (
      <Alert severity="error" sx={{ py: 0 }}>
        Il manque {formatEuros(-ecart)} pour financer le projet.
      </Alert>
    );
  }
  return (
    <Alert severity="info" sx={{ py: 0 }}>
      Excédent de {formatEuros(ecart)} : le prêt peut baisser.
    </Alert>
  );
}

// Plan de financement : coût du projet face à ce qui le finance, puis les
// alertes (équilibre, apport, capacité d'emprunt).
function FinancingPlan({ financing, valeurBien, capacity }) {
  const content =
    valeurBien <= 0 ? (
      <Typography variant="body2" sx={{ color: "text.secondary" }}>
        Renseignez la valeur du bien pour voir le plan de financement.
      </Typography>
    ) : (
      <FinancingPlanDetails financing={financing} capacity={capacity} />
    );

  return (
    <Paper sx={{ p: 1.5 }}>
      <Typography sx={TITLE_SX}>Plan de financement</Typography>
      {content}
    </Paper>
  );
}

function FinancingPlanDetails({ financing, capacity }) {
  const isAboveCapacity =
    capacity.montantMax > 0 && financing.montantEmprunte > capacity.montantMax;
  const isLtvTooHigh =
    financing.loanToValue !== null &&
    financing.loanToValue > MAX_LOAN_TO_VALUE_PERCENT;

  return (
    <Box sx={COLUMN_SX}>
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", md: "repeat(2, minmax(0, 1fr))" },
          columnGap: 4,
          rowGap: 1,
        }}
      >
        <Box sx={COLUMN_SX}>
          <Typography variant="caption" sx={{ color: "text.secondary" }}>
            Coût du projet
          </Typography>
          <PlanRow label="Prix du bien" value={financing.valeurBien} />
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

        <Box sx={COLUMN_SX}>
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
        <BalanceAlert ecart={financing.ecart} />
        {!financing.apportCouvreLesFrais && (
          <Alert severity="warning" sx={{ py: 0 }}>
            L&apos;apport ne couvre pas les frais :{" "}
            {formatEuros(financing.fraisFinancesParPret)} de frais sont financés
            par le prêt (prêt « à 110 % »). Les banques l&apos;acceptent
            rarement : il faut en général au moins{" "}
            {formatEuros(financing.fraisTotaux)} d&apos;apport.
          </Alert>
        )}
        {isAboveCapacity && (
          <Alert severity="warning" sx={{ py: 0 }}>
            Le prêt dépasse le maximum empruntable avec ces conditions (
            {formatEuros(capacity.montantMax)}).
          </Alert>
        )}
      </Box>

      <Box
        sx={{
          mt: 1,
          display: "flex",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 1,
          color: "text.secondary",
        }}
      >
        <Typography variant="caption">
          {PROJECT_LABELS.loanToValue} :{" "}
          <Box
            component="span"
            sx={{
              color: isLtvTooHigh ? "error.main" : "inherit",
              fontWeight: isLtvTooHigh ? 700 : 400,
            }}
          >
            {financing.loanToValue !== null
              ? `${formatAmount(financing.loanToValue, 1)} %`
              : EMPTY_VALUE}
          </Box>
        </Typography>
        {capacity.montantMax > 0 && (
          <Typography variant="caption">
            Prêt maximum ({formatAmount(capacity.seuilPercent, 0)} %
            d&apos;endettement, conditions actuelles) :{" "}
            {formatEuros(capacity.montantMax)}
          </Typography>
        )}
      </Box>
    </Box>
  );
}

export default FinancingPlan;
