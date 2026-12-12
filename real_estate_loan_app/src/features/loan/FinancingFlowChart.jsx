import { Box, IconButton, Tooltip, Typography } from "@mui/material";
import { formatAmount } from "../../utils/calculations";
import { BRAND_COLORS } from "../../themeTokens";

// Diagramme de flux (Sankey) : apport et prêt -> notaire, garantie, bien.
const WIDTH = 600;
const HEIGHT = 240;
const PADDING_Y = 10;
const NODE_WIDTH = 14;
const NODE_GAP = 14;
const LEFT_X = 150;
const RIGHT_X = WIDTH - 150 - NODE_WIDTH;
const LABEL_LINE_HEIGHT = 30;
const ALERT_COLOR = "#DC2626";
// Au toucher, durée d'affichage des infobulles (ms) : le temps de les lire.
const TOOLTIP_TOUCH_DURATION_SHORT = 6000;
const TOOLTIP_TOUCH_DURATION_LONG = 10000;

const SOURCE_NODES = [
  { key: "apport", label: "Apport", color: BRAND_COLORS.emerald },
  { key: "pret", label: "Prêt", color: BRAND_COLORS.primary },
];

const USE_NODES = [
  { key: "notaire", label: "Frais de notaire", color: BRAND_COLORS.textSecondary },
  { key: "garantie", label: "Frais de garantie", color: BRAND_COLORS.warningStrong },
  { key: "bien", label: "Prix du bien", color: BRAND_COLORS.accent },
];

// Place les nœuds d'une colonne de haut en bas, hauteur proportionnelle.
function layoutColumn(nodes, values, scale) {
  let y = PADDING_Y;
  return nodes
    .filter((node) => values[node.key] > 0)
    .map((node) => {
      const height = Math.max(2, values[node.key] * scale);
      const placed = { ...node, value: values[node.key], y, height };
      y += height + NODE_GAP;
      return placed;
    });
}

// Centre chaque étiquette sur son nœud, sans chevauchement.
function layoutLabels(nodes) {
  let minY = 0;
  return nodes.map((node) => {
    const y = Math.max(minY, node.y + node.height / 2 - LABEL_LINE_HEIGHT / 2);
    minY = y + LABEL_LINE_HEIGHT;
    return { ...node, labelY: y };
  });
}

function flowPath(x0, y0Top, x1, y1Top, thickness) {
  const xMid = (x0 + x1) / 2;
  const y0Bottom = y0Top + thickness;
  const y1Bottom = y1Top + thickness;
  return [
    `M ${x0} ${y0Top}`,
    `C ${xMid} ${y0Top}, ${xMid} ${y1Top}, ${x1} ${y1Top}`,
    `L ${x1} ${y1Bottom}`,
    `C ${xMid} ${y1Bottom}, ${xMid} ${y0Bottom}, ${x0} ${y0Bottom}`,
    "Z",
  ].join(" ");
}

function NodeLabel({ node, x, anchor }) {
  return (
    <text x={x} y={node.labelY + 12} textAnchor={anchor}>
      <tspan x={x} fontSize="13" fill={BRAND_COLORS.textSecondary}>
        {node.label}
      </tspan>
      <tspan x={x} dy="15" fontSize="14" fontWeight="700" fill="currentColor">
        {formatAmount(node.value, 0)} €
      </tspan>
    </text>
  );
}

function InfoIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="2" />
      <line x1="12" y1="11" x2="12" y2="17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <circle cx="12" cy="7.5" r="1.3" fill="currentColor" />
    </svg>
  );
}

// Part du prix du bien payée par l'apport et par le prêt, en %.
function getBienSplit(flows, prixBien) {
  if (prixBien <= 0) {
    return { apport: 0, pret: 0 };
  }
  const apportBien = flows
    .filter((flow) => flow.source === "apport" && flow.use === "bien")
    .reduce((sum, flow) => sum + flow.value, 0);
  const apport = Math.round((apportBien / prixBien) * 100);
  return { apport, pret: 100 - apport };
}

function Explanation({ financement }) {
  const { flows, uses, fraisTotaux, fraisFinancesParPret, apportCouvreLesFrais } =
    financement;
  const split = getBienSplit(flows, uses.bien);
  const partFraisApport =
    fraisTotaux > 0
      ? Math.round(((fraisTotaux - fraisFinancesParPret) / fraisTotaux) * 100)
      : 100;

  return (
    <Box sx={{ p: 0.5, fontSize: "0.85rem", lineHeight: 1.45 }}>
      <Box component="p" sx={{ m: 0, mb: 1, fontWeight: 700 }}>
        {apportCouvreLesFrais
          ? `Votre apport paie les frais (${formatAmount(fraisTotaux, 0)} €) et ${split.apport} % du bien. Le prêt finance ${split.pret} % du bien.`
          : `Votre apport ne couvre que ${partFraisApport} % des frais. Le prêt finance le reste des frais et 100 % du bien.`}
      </Box>
      <Box component="p" sx={{ m: 0 }}>
        À gauche, d&apos;où vient l&apos;argent. À droite, où il va. Plus une
        bande est épaisse, plus le montant est grand.
      </Box>
      {!apportCouvreLesFrais && (
        <Box component="p" sx={{ m: 0, mt: 1 }}>
          En rouge : les frais payés par le prêt.
        </Box>
      )}
    </Box>
  );
}

const LTV_EXPLANATION =
  "Loan to Value : part du prix du bien financée par le prêt (prêt ÷ prix du bien). Plus elle est basse, plus votre apport est important et plus votre dossier est solide.";

function LtvTile({ ltvEffectif, ltvCible }) {
  const isAboveTarget = ltvEffectif > ltvCible;
  return (
    <Tooltip title={LTV_EXPLANATION} enterTouchDelay={0} leaveTouchDelay={TOOLTIP_TOUCH_DURATION_SHORT} arrow>
      <Box
        tabIndex={0}
        sx={{
          width: "fit-content",
          alignSelf: "center",
          textAlign: "center",
          px: 1,
          py: 0.5,
          borderRadius: 1.5,
          border: 1,
          borderColor: isAboveTarget ? "error.light" : "success.light",
          cursor: "help",
        }}
      >
        <Typography sx={{ fontSize: "0.7rem", color: "text.secondary" }}>
          LTV
        </Typography>
        <Typography
          sx={{
            fontSize: "1.1rem",
            fontWeight: 700,
            lineHeight: 1.2,
            color: isAboveTarget ? "error.main" : "success.main",
          }}
        >
          {ltvEffectif} %
        </Typography>
        <Typography sx={{ fontSize: "0.7rem", color: "text.secondary" }}>
          cible {ltvCible} %
        </Typography>
      </Box>
    </Tooltip>
  );
}

function FinancingFlowChart({ financement, ltvEffectif, ltvCible }) {
  const { flows, sources, uses, apportCouvreLesFrais } = financement;
  const total = Math.max(
    sources.apport + sources.pret,
    uses.notaire + uses.garantie + uses.bien,
  );

  if (total <= 0) {
    return null;
  }

  const visibleSources = SOURCE_NODES.filter((node) => sources[node.key] > 0);
  const visibleUses = USE_NODES.filter((node) => uses[node.key] > 0);
  const maxNodes = Math.max(visibleSources.length, visibleUses.length);
  const scale =
    (HEIGHT - 2 * PADDING_Y - (maxNodes - 1) * NODE_GAP) / total;

  const sourceNodes = layoutLabels(layoutColumn(SOURCE_NODES, sources, scale));
  const useNodes = layoutLabels(layoutColumn(USE_NODES, uses, scale));

  // Chaque flux s'empile sous le précédent, côté source comme côté usage.
  const sourceCursor = Object.fromEntries(
    sourceNodes.map((node) => [node.key, node.y]),
  );
  const useCursor = Object.fromEntries(
    useNodes.map((node) => [node.key, node.y]),
  );
  const drawnFlows = flows
    .filter((flow) => flow.source in sourceCursor && flow.use in useCursor)
    .map((flow) => {
      const thickness = flow.value * scale;
      const path = flowPath(
        LEFT_X + NODE_WIDTH,
        sourceCursor[flow.source],
        RIGHT_X,
        useCursor[flow.use],
        thickness,
      );
      sourceCursor[flow.source] += thickness;
      useCursor[flow.use] += thickness;

      const isFeeFinancedByLoan = flow.source === "pret" && flow.use !== "bien";
      const sourceNode = SOURCE_NODES.find((node) => node.key === flow.source);
      const useNode = USE_NODES.find((node) => node.key === flow.use);
      return {
        ...flow,
        path,
        color: isFeeFinancedByLoan ? ALERT_COLOR : sourceNode.color,
        opacity: isFeeFinancedByLoan ? 0.6 : 0.3,
        title: `${sourceNode.label} → ${useNode.label} : ${formatAmount(flow.value, 0)} €`,
      };
    });

  const description = drawnFlows.map((flow) => flow.title).join(" ; ");

  return (
    <Box>
      <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, mb: 1 }}>
        <Typography sx={{ fontSize: "0.875rem", fontWeight: 600 }}>
          Qui paie quoi
        </Typography>
        <Tooltip
          title={<Explanation financement={financement} />}
          enterTouchDelay={0}
          leaveTouchDelay={TOOLTIP_TOUCH_DURATION_LONG}
          arrow
          placement="bottom-start"
        >
          <IconButton
            size="small"
            aria-label="Comment lire ce diagramme"
            sx={{ color: "text.secondary", p: 0.5 }}
          >
            <InfoIcon />
          </IconButton>
        </Tooltip>
      </Box>
      <Box
        sx={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 1,
        }}
      >
      <Box
        component="svg"
        viewBox={`0 0 ${WIDTH} ${HEIGHT + LABEL_LINE_HEIGHT}`}
        role="img"
        aria-label={`Répartition du financement : ${description}`}
        sx={{
          flex: 1,
          minWidth: 0,
          width: "100%",
          height: "auto",
          display: "block",
          color: "text.primary",
        }}
      >
        {drawnFlows.map((flow) => (
          <path
            key={`${flow.source}-${flow.use}`}
            d={flow.path}
            fill={flow.color}
            fillOpacity={flow.opacity}
          >
            <title>{flow.title}</title>
          </path>
        ))}
        {[...sourceNodes.map((n) => ({ ...n, x: LEFT_X })), ...useNodes.map((n) => ({ ...n, x: RIGHT_X }))].map(
          (node) => (
            <rect
              key={node.key}
              x={node.x}
              y={node.y}
              width={NODE_WIDTH}
              height={node.height}
              rx={3}
              fill={node.color}
            >
              <title>{`${node.label} : ${formatAmount(node.value, 0)} €`}</title>
            </rect>
          ),
        )}
        {sourceNodes.map((node) => (
          <NodeLabel key={node.key} node={node} x={LEFT_X - 10} anchor="end" />
        ))}
        {useNodes.map((node) => (
          <NodeLabel
            key={node.key}
            node={node}
            x={RIGHT_X + NODE_WIDTH + 10}
            anchor="start"
          />
        ))}
      </Box>
      {Number.isFinite(ltvEffectif) && (
        <LtvTile ltvEffectif={ltvEffectif} ltvCible={ltvCible} />
      )}
      </Box>
      {!apportCouvreLesFrais && (
        <Typography variant="caption" sx={{ color: ALERT_COLOR, display: "block" }}>
          En rouge : frais payés par le prêt faute d&apos;apport suffisant.
        </Typography>
      )}
    </Box>
  );
}

export default FinancingFlowChart;
