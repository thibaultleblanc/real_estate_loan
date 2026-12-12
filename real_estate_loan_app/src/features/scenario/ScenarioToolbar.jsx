import { useState } from "react";
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Stack,
  Typography,
} from "@mui/material";
import { SCENARIO_STEP_COUNT } from "../../constants/scenarioFlow";
import { BRAND_COLORS } from "../../themeTokens";

function ScenarioToolbar({ scenario, onExport, onImportRequest, onReset }) {
  const [isResetDialogOpen, setIsResetDialogOpen] = useState(false);

  function confirmReset() {
    setIsResetDialogOpen(false);
    onReset();
  }

  return (
    <Stack
      direction={{ xs: "column", md: "row" }}
      spacing={1.2}
      sx={{
        alignItems: { xs: "stretch", md: "center" },
        justifyContent: "space-between",
        p: { xs: 1.6, md: 2 },
        borderRadius: 3,
        border: `1px solid ${BRAND_COLORS.divider}`,
        background: "rgba(255, 255, 255, 0.75)",
        backdropFilter: "blur(6px)",
        mb: 2,
      }}
    >
      <Typography sx={{ color: BRAND_COLORS.primary, fontWeight: 700 }}>
        Scénario en cours : étape {scenario.currentStep + 1} /{" "}
        {SCENARIO_STEP_COUNT}
      </Typography>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
        <Button variant="contained" color="primary" onClick={onExport}>
          Exporter JSON
        </Button>
        <Button variant="outlined" onClick={onImportRequest}>
          Importer JSON
        </Button>
        <Button
          variant="text"
          color="inherit"
          onClick={() => setIsResetDialogOpen(true)}
        >
          Réinitialiser
        </Button>
      </Stack>

      <Dialog
        open={isResetDialogOpen}
        onClose={() => setIsResetDialogOpen(false)}
        aria-labelledby="reset-dialog-title"
      >
        <DialogTitle id="reset-dialog-title">
          Réinitialiser le scénario ?
        </DialogTitle>
        <DialogContent>
          <DialogContentText>
            Toutes vos saisies et vos réglages seront effacés, sans retour
            possible. Exportez le scénario avant si vous voulez le garder.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setIsResetDialogOpen(false)} autoFocus>
            Annuler
          </Button>
          <Button color="error" variant="contained" onClick={confirmReset}>
            Réinitialiser
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}

export default ScenarioToolbar;
