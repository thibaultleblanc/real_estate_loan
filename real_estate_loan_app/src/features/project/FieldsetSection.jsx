import { Box } from "@mui/material";

// Carte de saisie avec titre dans la bordure (Bien, Financement, Prêt).
function FieldsetSection({ title, children }) {
  return (
    <Box
      component="fieldset"
      sx={{
        border: "1px solid",
        borderColor: "divider",
        borderRadius: 2,
        p: 2,
        margin: 0,
        minWidth: 0,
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

export default FieldsetSection;
