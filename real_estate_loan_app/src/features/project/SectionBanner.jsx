import { Box } from "@mui/material";
import { BRAND_GRADIENTS } from "../../themeTokens";

// Bandeau de titre d'un bloc de la page (« Projet immobilier »,
// « Négociation »…).
function SectionBanner({ children, sx }) {
  return (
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
        ...sx,
      }}
    >
      {children}
    </Box>
  );
}

export default SectionBanner;
