import { DEFAULT_FACTORY_SETTINGS } from "../utils/factorySettings";
import {
  formatReferenceDate,
  MARKET_RATE_DUREES,
  REFERENCE_DATA,
} from "./referenceData";

// Date affichée pour les taux du marché (celle du bon taux à 20 ans).
// Les taux d'une durée absente du barème sont interpolés : voir
// getMarketLoanRates.
export const MARKET_RATES_DATE =
  formatReferenceDate(REFERENCE_DATA.tauxBon20.updatedAt) ?? "date inconnue";

function round2(value) {
  return Math.round(value * 100) / 100;
}

// Taux bon, moyen et mauvais pour une durée, d'après les réglages : interpolation
// linéaire entre les durées du barème, valeurs extrêmes en dehors.
export function getMarketLoanRates(
  duree,
  settings = DEFAULT_FACTORY_SETTINGS,
) {
  const table = MARKET_RATE_DUREES.map((rowDuree) => ({
    duree: rowDuree,
    bon: Number(settings[`tauxBon${rowDuree}`]) || 0,
    moyen: Number(settings[`tauxMoyen${rowDuree}`]) || 0,
    mauvais: Number(settings[`tauxMauvais${rowDuree}`]) || 0,
  }));
  const pick = (row) => ({ bon: row.bon, moyen: row.moyen, mauvais: row.mauvais });
  const first = table[0];
  const last = table[table.length - 1];

  if (!Number.isFinite(duree) || duree <= first.duree) {
    return pick(first);
  }
  if (duree >= last.duree) {
    return pick(last);
  }

  const upperIndex = table.findIndex((row) => row.duree >= duree);
  const lower = table[upperIndex - 1];
  const upper = table[upperIndex];
  const ratio = (duree - lower.duree) / (upper.duree - lower.duree);

  const interpolate = (key) =>
    round2(lower[key] + (upper[key] - lower[key]) * ratio);

  return {
    bon: interpolate("bon"),
    moyen: interpolate("moyen"),
    mauvais: interpolate("mauvais"),
  };
}

export function getMarketInsuranceRates(settings = DEFAULT_FACTORY_SETTINGS) {
  return {
    bon: Number(settings.assuranceBonne) || 0,
    mauvais: Number(settings.assuranceMauvaise) || 0,
  };
}
