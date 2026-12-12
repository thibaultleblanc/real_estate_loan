import { Box, Typography } from "@mui/material";
import { formatAmount } from "../../utils/calculations";
import { EMPTY_VALUE, formatSignedEuros, getGainColor } from "./format";

// Repères rapides en tête du bloc Négociation : bonnes / mauvaises
// conditions, 0,1 point de taux, 5 000 € de rabais.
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

function NegotiationQuickFacts({
  negotiation,
  dureePret,
  goodVariant,
  badVariant,
}) {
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

export default NegotiationQuickFacts;
