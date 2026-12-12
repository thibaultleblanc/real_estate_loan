import { useState } from "react";
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Button,
  Drawer,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import { BRAND_COLORS } from "../../themeTokens";
import {
  getSettingReference,
  MARKET_RATE_TABLE,
  SETTINGS_FIELDS,
  SETTINGS_SECTIONS,
} from "../../utils/factorySettings";

// Largeur du panneau : presque tout l'écran sur mobile (le bouton reste
// visible à droite), large mais pas plein écran sur ordinateur.
const DRAWER_WIDTH = {
  xs: "calc(100vw - 4.5rem)",
  md: "min(60rem, 80vw)",
};
const TOGGLE_BUTTON_LEFT_OPEN = {
  xs: "calc(100vw - 4rem)",
  md: "calc(min(60rem, 80vw) + 1rem)",
};
const TOGGLE_BUTTON_LEFT_CLOSED = "1rem";
import { formatReferenceDate } from "../../constants/referenceData";

// Sous chaque réglage : date de dernière vérification et source.
function ReferenceHelper({ settingKey }) {
  const reference = getSettingReference(settingKey);
  if (!reference) {
    return null;
  }
  const date = formatReferenceDate(reference.updatedAt);
  return (
    <Box component="span" sx={{ display: "block" }}>
      <Box
        component="span"
        sx={{ color: date ? "text.secondary" : "warning.main", fontWeight: 600 }}
      >
        {date ? `Vérifié le ${date}` : "À vérifier"}
      </Box>
      {` · ${reference.source}`}
    </Box>
  );
}

const ALL_SECTION_TITLES = SETTINGS_SECTIONS.map((section) => section.title);

function FactorySettingsDrawer({
  open,
  onClose,
  settings,
  onSettingChange,
  onReset,
}) {
  const [expandedSections, setExpandedSections] = useState(ALL_SECTION_TITLES);

  const isAllExpanded = expandedSections.length === SETTINGS_SECTIONS.length;

  function handleNumberChange(field, value) {
    const parsed = Number.parseFloat(value);
    onSettingChange(field, Number.isFinite(parsed) ? parsed : 0);
  }

  function handleTaxBracketChange(index, key, value) {
    const nextTaxBrackets = (settings.taxBrackets || []).map((bracket) => ({
      ...bracket,
    }));
    if (!nextTaxBrackets[index]) {
      return;
    }

    const parsed = Number.parseFloat(value);
    if (key === "rate") {
      const ratePercent = Number.isFinite(parsed) ? parsed : 0;
      nextTaxBrackets[index].rate = Math.max(0, Math.min(1, ratePercent / 100));
    } else {
      const newUpperBound = Number.isFinite(parsed)
        ? Math.max(1, Math.round(parsed))
        : 1;
      nextTaxBrackets[index].upTo = newUpperBound;

      // Keep successive thresholds strictly increasing.
      for (let i = index + 1; i < nextTaxBrackets.length - 1; i += 1) {
        const previousUpTo = Number(nextTaxBrackets[i - 1].upTo) || 0;
        const currentUpTo = Number(nextTaxBrackets[i].upTo) || previousUpTo + 1;
        nextTaxBrackets[i].upTo = Math.max(
          previousUpTo + 1,
          Math.round(currentUpTo),
        );
      }
    }

    onSettingChange("taxBrackets", nextTaxBrackets);
  }

  function renderMarketTable() {
    const fieldsByKey = Object.fromEntries(
      SETTINGS_FIELDS.map((field) => [field.key, field]),
    );
    const usedKeys = MARKET_RATE_TABLE.rows.flatMap((row) =>
      row.keys.filter(Boolean),
    );
    // Sources distinctes, avec leur date, listées sous le tableau.
    const sources = [
      ...new Map(
        usedKeys
          .map((key) => getSettingReference(key))
          .filter(Boolean)
          .map((reference) => [reference.source, reference]),
      ).values(),
    ];

    return (
      <Box>
        <Typography variant="caption" sx={{ color: "text.secondary" }}>
          Taux nominaux et assurance, en % par an
        </Typography>
        <Box sx={{ overflowX: "auto" }}>
          <Table size="small" aria-label="Taux du marché">
            <TableHead>
              <TableRow>
                <TableCell />
                {MARKET_RATE_TABLE.columns.map((column) => (
                  <TableCell key={column} align="center" sx={{ fontWeight: 700 }}>
                    {column}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {MARKET_RATE_TABLE.rows.map((row) => (
                <TableRow key={row.label}>
                  <TableCell component="th" scope="row" sx={{ fontWeight: 700 }}>
                    {row.label}
                  </TableCell>
                  {row.keys.map((key, index) => {
                    const column = MARKET_RATE_TABLE.columns[index];
                    if (!key) {
                      return (
                        <TableCell key={column} align="center" sx={{ color: "text.disabled" }}>
                          —
                        </TableCell>
                      );
                    }
                    const field = fieldsByKey[key];
                    const reference = getSettingReference(key);
                    const date = formatReferenceDate(reference?.updatedAt);
                    return (
                      <TableCell key={column} align="center" sx={{ px: 0.5 }}>
                        <Tooltip
                          title={`${date ? `Vérifié le ${date}` : "À vérifier"} · ${reference?.source ?? ""}`}
                          arrow
                        >
                          <TextField
                            type="number"
                            value={settings[key] ?? ""}
                            onChange={(event) =>
                              handleNumberChange(key, event.target.value)
                            }
                            slotProps={{
                              htmlInput: {
                                min: field.min,
                                max: field.max,
                                step: field.step,
                                "aria-label": `${row.label} – ${column}`,
                              },
                            }}
                            size="small"
                            fullWidth
                          />
                        </Tooltip>
                      </TableCell>
                    );
                  })}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Box>
        <Typography
          variant="caption"
          sx={{ color: "text.secondary", display: "block", mt: 1 }}
        >
          Pour une durée entre deux colonnes (par exemple 22 ans), le taux est
          interpolé entre les deux colonnes voisines. En dessous de{" "}
          {MARKET_RATE_TABLE.columns[0]}, on prend la première colonne ;
          au-delà de la dernière durée, la dernière.
        </Typography>
        <Box component="ul" sx={{ m: 0, mt: 1, pl: 2.5 }}>
          {sources.map((reference) => {
            const date = formatReferenceDate(reference.updatedAt);
            return (
              <Typography
                key={reference.source}
                component="li"
                variant="caption"
                sx={{ color: "text.secondary" }}
              >
                <Box
                  component="span"
                  sx={{
                    color: date ? "text.secondary" : "warning.main",
                    fontWeight: 600,
                  }}
                >
                  {date ? `Vérifié le ${date}` : "À vérifier"}
                </Box>
                {` · ${reference.source}`}
              </Typography>
            );
          })}
        </Box>
      </Box>
    );
  }

  function renderTaxBrackets() {
    return (
      <Stack spacing={1.25}>
                      {(settings.taxBrackets || []).map((bracket, index) => {
                        const isLast =
                          index === (settings.taxBrackets || []).length - 1;
                        const lowerBound =
                          index === 0
                            ? 0
                            : Number(
                                settings.taxBrackets[index - 1]?.upTo || 0,
                              ) + 1;
                        return (
                          <Box
                            key={`tax-bracket-${index}`}
                            sx={{
                              p: 1,
                              border: `1px solid ${BRAND_COLORS.divider}`,
                              borderRadius: 1.5,
                              bgcolor: "#fafafa",
                            }}
                          >
                            <Typography
                              variant="caption"
                              sx={{ color: "text.secondary" }}
                            >
                              {isLast
                                ? `Tranche ${index + 1} (à partir de ${lowerBound} €)`
                                : `Tranche ${index + 1} (${lowerBound} € a ${bracket.upTo} €)`}
                            </Typography>
                            <Stack
                              direction={{ xs: "column", sm: "row" }}
                              spacing={1}
                              sx={{ mt: 0.6 }}
                            >
                              <TextField
                                label={isLast ? "Plafond" : "Plafond (€)"}
                                type="number"
                                value={isLast ? "" : bracket.upTo}
                                onChange={(event) =>
                                  handleTaxBracketChange(
                                    index,
                                    "upTo",
                                    event.target.value,
                                  )
                                }
                                slotProps={{ htmlInput: { min: 0, step: 1 } }}
                                size="small"
                                fullWidth
                                disabled={isLast}
                                helperText={
                                  isLast
                                    ? "Dernière tranche : sans plafond"
                                    : undefined
                                }
                              />
                              <TextField
                                label="Taux (%)"
                                type="number"
                                value={(Number(bracket.rate) * 100).toFixed(2)}
                                onChange={(event) =>
                                  handleTaxBracketChange(
                                    index,
                                    "rate",
                                    event.target.value,
                                  )
                                }
                                slotProps={{
                                  htmlInput: { min: 0, max: 100, step: 0.1 },
                                }}
                                size="small"
                                fullWidth
                              />
                            </Stack>
                          </Box>
                        );
                      })}
                    </Stack>
    );
  }

  function toggleAllSections() {
    setExpandedSections(isAllExpanded ? [] : ALL_SECTION_TITLES);
  }

  function handleSectionToggle(sectionTitle, isExpanded) {
    setExpandedSections((current) => {
      if (isExpanded) {
        return current.includes(sectionTitle)
          ? current
          : [...current, sectionTitle];
      }

      return current.filter((title) => title !== sectionTitle);
    });
  }

  return (
    <>
      <Button
        variant="contained"
        onClick={onClose}
        sx={{
          position: "fixed",
          left: open ? TOGGLE_BUTTON_LEFT_OPEN : TOGGLE_BUTTON_LEFT_CLOSED,
          top: "50%",
          transform: "translateY(-50%)",
          transition: "left 220ms ease",
          zIndex: 1300,
          minWidth: 0,
          width: 51,
          height: 51,
          p: 0,
          borderRadius: 999,
          boxShadow: "0 10px 25px rgba(79, 70, 229, 0.28)",
          fontSize: "2.4rem",
          lineHeight: 1,
        }}
        aria-label={open ? "Fermer les réglages" : "Ouvrir les réglages"}
      >
        ⚙
      </Button>
      <Drawer anchor="left" open={open} onClose={onClose}>
        <Box
          sx={{
            width: DRAWER_WIDTH,
            p: 3,
            display: "flex",
            flexDirection: "column",
            gap: 2,
            bgcolor: "#fcfbff",
            minHeight: "100%",
          }}
        >
          <Box>
            <Typography variant="overline" sx={{ letterSpacing: 1.5 }}>
              Paramètres usine
            </Typography>
            <Typography variant="h5" sx={{ fontWeight: 700 }}>
              Réglages en direct
            </Typography>
            <Typography variant="body2" sx={{ color: "text.secondary", mt: 1 }}>
              Ces valeurs pilotent les calculs du site en direct et sont
              sauvegardées dans le scénario.
            </Typography>
          </Box>

          <Stack spacing={2}>
            <Typography
              variant="body2"
              onClick={toggleAllSections}
              sx={{
                color: BRAND_COLORS.primary,
                fontWeight: 600,
                cursor: "pointer",
                alignSelf: "flex-end",
                userSelect: "none",
              }}
            >
              {isAllExpanded ? "Tout réduire" : "Tout déplier"}
            </Typography>
            {SETTINGS_SECTIONS.map((section) => (
              <Accordion
                key={section.title}
                expanded={expandedSections.includes(section.title)}
                onChange={(_, isExpanded) =>
                  handleSectionToggle(section.title, isExpanded)
                }
                disableGutters
                elevation={0}
                sx={{
                  border: `1px solid ${BRAND_COLORS.divider}`,
                  borderRadius: 2,
                  bgcolor: "#ffffff",
                  overflow: "hidden",
                  "&:before": { display: "none" },
                }}
              >
                <AccordionSummary
                  expandIcon={
                    <Typography
                      sx={{ color: BRAND_COLORS.primary, fontWeight: 700 }}
                    >
                      v
                    </Typography>
                  }
                  sx={{ px: 1.5, py: 0.25 }}
                >
                  <Typography
                    variant="subtitle2"
                    sx={{ fontWeight: 700, color: BRAND_COLORS.primary }}
                  >
                    {section.title}
                  </Typography>
                </AccordionSummary>
                <AccordionDetails sx={{ px: 1.5, pb: 1.5, pt: 0 }}>
                  <Stack spacing={1.25}>
                    {section.layout === "marketTable" ? (
                      renderMarketTable()
                    ) : (
                    <Box
                      sx={{
                        display: "grid",
                        gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
                        gap: 1.25,
                      }}
                    >
                    {section.fields.map((field) => (
                      <TextField
                        key={field.key}
                        label={field.label}
                        type="number"
                        value={settings[field.key] ?? ""}
                        onChange={(event) =>
                          handleNumberChange(field.key, event.target.value)
                        }
                        slotProps={{
                          htmlInput: {
                            min: field.min,
                            max: field.max,
                            step: field.step,
                          },
                        }}
                        helperText={<ReferenceHelper settingKey={field.key} />}
                        size="small"
                        fullWidth
                      />
                    ))}
                    </Box>
                    )}
                    {section.hasTaxBrackets && (
                      <>
                        <Typography
                          variant="caption"
                          sx={{ color: "text.secondary" }}
                        >
                          Barème de l&apos;impôt
                          <ReferenceHelper settingKey="taxBrackets" />
                        </Typography>
                        {renderTaxBrackets()}
                      </>
                    )}
                  </Stack>
                </AccordionDetails>
              </Accordion>
            ))}
          </Stack>

          <Button variant="outlined" onClick={onReset}>
            Réinitialiser les réglages usine
          </Button>
        </Box>
      </Drawer>
    </>
  );
}

export default FactorySettingsDrawer;
