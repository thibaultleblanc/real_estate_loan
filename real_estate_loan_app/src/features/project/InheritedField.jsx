import { TextField } from "@mui/material";
import { PROJECT_NUMERIC_BOUNDS } from "../../constants/project";
import { formatNumber } from "../../utils/calculations";

// Champ qui reprend une valeur d'ailleurs tant qu'il est vide : la valeur
// reprise s'affiche en grisé, et vider le champ la fait revenir.
// En mode compact (grilles de taux), un libellé court par case ; la façon
// de revenir à la valeur reprise est expliquée une fois sous la grille.
function InheritedField({
  label,
  field,
  ownValue,
  resolved,
  source,
  formatInherited = (value) => formatNumber(value),
  step = "any",
  onFieldChange,
  compact = false,
  sx,
}) {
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
      placeholder={formatInherited(resolved.value)}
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
      sx={{ minWidth: 0, ...sx }}
    />
  );
}

export default InheritedField;
