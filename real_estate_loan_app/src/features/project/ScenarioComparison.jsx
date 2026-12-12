import {
  Box,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import { formatAmount } from "../../utils/calculations";
import { EMPTY_VALUE } from "./format";

// Comparatif Bon / Actuel / Mauvais en un seul tableau : mensualité, coût
// du crédit et taux d'endettement. La colonne « Actuel » est mise en avant.
function ScenarioComparison({
  variants,
  hasLoan,
  fraisGarantie,
  seuilPercent,
}) {
  const euros = (value) =>
    hasLoan ? `${formatAmount(value, 0)} €` : EMPTY_VALUE;

  const rows = [
    {
      label: "Mensualité",
      strong: true,
      value: (summary) => euros(summary.monthlyTotal),
    },
    { label: "dont prêt", value: (summary) => euros(summary.monthlyPayment) },
    {
      label: "dont assurance",
      value: (summary) => euros(summary.monthlyInsurance),
    },
    {
      label: "Coût du crédit",
      strong: true,
      value: (summary) => euros(summary.totalCreditCost),
    },
    {
      label: "dont intérêts",
      value: (summary) => euros(summary.totalInterest),
    },
    {
      label: "dont assurance",
      value: (summary) => euros(summary.totalInsurance),
    },
    { label: "dont garantie", value: () => euros(fraisGarantie) },
    {
      label: "Taux d'endettement",
      strong: true,
      value: (summary) =>
        hasLoan && summary.debtRatio !== null
          ? `${formatAmount(summary.debtRatio, 1)} %`
          : EMPTY_VALUE,
      color: (summary) => {
        if (!hasLoan || summary.debtRatio === null) {
          return "text.secondary";
        }
        return summary.debtRatio <= seuilPercent
          ? "success.main"
          : "error.main";
      },
    },
  ];

  const cellSx = (variant, row) => ({
    textAlign: "right",
    fontWeight: row.strong ? 700 : 400,
    color:
      row.color?.(variant.summary) ??
      (row.strong && variant.key === "current"
        ? "text.primary"
        : "text.secondary"),
    bgcolor: variant.key === "current" ? "action.hover" : undefined,
    whiteSpace: "nowrap",
  });

  return (
    <Box sx={{ overflowX: "auto" }}>
      <Table size="small" aria-label="Comparatif Bon / Actuel / Mauvais">
        <TableHead>
          <TableRow>
            <TableCell />
            {variants.map((variant) => (
              <TableCell
                key={variant.key}
                sx={{
                  textAlign: "right",
                  bgcolor:
                    variant.key === "current" ? "action.hover" : undefined,
                }}
              >
                <Typography variant="body2" sx={{ fontWeight: 700 }}>
                  {variant.label}
                </Typography>
                <Typography variant="caption" sx={{ color: "text.secondary" }}>
                  {formatAmount(variant.rate, 2)} % ·{" "}
                  {formatAmount(variant.insurance, 2)} %
                </Typography>
              </TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((row, index) => (
            <TableRow key={`${row.label}-${index}`}>
              <TableCell
                sx={{
                  fontWeight: row.strong ? 700 : 400,
                  color: row.strong ? "text.primary" : "text.secondary",
                  pl: row.strong ? 2 : 4,
                }}
              >
                {row.label}
              </TableCell>
              {variants.map((variant) => (
                <TableCell key={variant.key} sx={cellSx(variant, row)}>
                  {row.value(variant.summary)}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <Typography variant="caption" sx={{ color: "text.secondary" }}>
        Taux · assurance sous chaque colonne. Seuil d&apos;endettement :{" "}
        {formatAmount(seuilPercent, 0)} %.
      </Typography>
    </Box>
  );
}

export default ScenarioComparison;
