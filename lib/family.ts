/**
 * poof.fun token families — pure functions only, no chain calls.
 *
 * A family is 1–10 tokens that differ only in name and ticker. They share
 * ONE supply count, ONE pot of money and ONE price. The price depends only on
 * the family supply (all names added together), so every name always trades
 * at the same price.
 *
 * Curve: price(S) = startPrice + slope × S, where S is the family supply.
 * Buying mints the chosen name and moves S up. Selling burns the chosen name
 * and moves S down, paid out of the pot. Swapping between names is 1:1 and
 * does not move S or the price.
 *
 * Fees are taken on buys only and kept outside the pot, so the pot always
 * equals the area under the curve and every holder can be paid.
 *
 * Index 0 is the main token (#1).
 * Simulation only. The onchain contracts must enforce the same rules.
 */

import {
  CURVE_END_PRICE_USD,
  CURVE_START_PRICE_USD,
  FAMILY_FEE_BPS,
  FAMILY_SUPPLY_CAP,
  GRADUATING_FRACTION,
  GRADUATION_THRESHOLD_USD,
  MAX_FAMILY_NAMES,
  MIN_FAMILY_NAMES,
} from "./protocol";

export interface CurveParams {
  /** Price at family supply 0 (USD). */
  startPrice: number;
  /** Price at family supply = cap (USD). */
  endPrice: number;
  /** Maximum family supply across all names. */
  cap: number;
  /** Fee on buys, in basis points. */
  feeBps: number;
}

export const DEFAULT_CURVE: CurveParams = {
  startPrice: CURVE_START_PRICE_USD,
  endPrice: CURVE_END_PRICE_USD,
  cap: FAMILY_SUPPLY_CAP,
  feeBps: FAMILY_FEE_BPS,
};

export const MAIN_NAME_INDEX = 0;

export interface FamilyName {
  name: string;
  ticker: string;
  /** Tokens of this name in circulation. */
  supply: number;
}

export interface FamilyState {
  names: FamilyName[];
  /** USD held for holders. Always equals the area under the curve. */
  pot: number;
  /** Cumulative fees collected (USD), kept outside the pot. */
  fees: number;
}

export interface FamilyBuyQuote {
  nameIndex: number;
  /** USD actually spent, fee included. Less than requested if the family fills up. */
  grossSpent: number;
  fee: number;
  /** USD that goes into the pot. */
  netToPot: number;
  /** USD returned to the buyer when the family fills up. */
  refund: number;
  tokensOut: number;
  priceBefore: number;
  priceAfter: number;
  /** Average curve price paid per token, before fee. */
  avgFillPrice: number;
  /** Price change as a fraction (0.01 = 1%). */
  priceImpact: number;
  /** True when this buy fills the family to its cap. */
  fillsFamily: boolean;
}

export interface FamilySellQuote {
  nameIndex: number;
  tokensSold: number;
  usdOut: number;
  priceBefore: number;
  priceAfter: number;
  avgSellPrice: number;
  priceImpact: number;
}

/* ---------- curve math ---------- */

function slopeOf(c: CurveParams): number {
  return (c.endPrice - c.startPrice) / c.cap;
}

function checkCurve(c: CurveParams): void {
  if (!(c.startPrice > 0) || !(c.endPrice >= c.startPrice) || !(c.cap > 0)) {
    throw new Error("Invalid curve settings.");
  }
  if (!(c.feeBps >= 0) || c.feeBps >= 10_000) {
    throw new Error("Invalid fee setting.");
  }
}

/** Price at a given family supply. */
export function priceAtSupply(supply: number, curve: CurveParams = DEFAULT_CURVE): number {
  return curve.startPrice + slopeOf(curve) * supply;
}

/** USD needed to take the family from zero supply up to `supply`. */
export function areaUnderCurve(supply: number, curve: CurveParams = DEFAULT_CURVE): number {
  return curve.startPrice * supply + 0.5 * slopeOf(curve) * supply * supply;
}

/** Inverse of areaUnderCurve: the family supply that `area` USD buys up to. */
function supplyForArea(area: number, curve: CurveParams): number {
  const k = slopeOf(curve);
  const p0 = curve.startPrice;
  return (2 * area) / (p0 + Math.sqrt(p0 * p0 + 2 * k * area));
}

/* ---------- state ---------- */

/** Create an empty family. The first entry is the main token (#1). */
export function createFamily(defs: { name: string; ticker: string }[]): FamilyState {
  if (defs.length < MIN_FAMILY_NAMES || defs.length > MAX_FAMILY_NAMES) {
    throw new Error(
      `A family holds ${MIN_FAMILY_NAMES}–${MAX_FAMILY_NAMES} names, got ${defs.length}.`,
    );
  }
  const seen = new Set<string>();
  const names = defs.map((d) => {
    const name = d.name.trim();
    const ticker = d.ticker.trim().toUpperCase();
    if (!name || !ticker) throw new Error("Every name needs a name and a ticker.");
    if (seen.has(ticker)) throw new Error(`Ticker ${ticker} is used twice in this family.`);
    seen.add(ticker);
    return { name, ticker, supply: 0 };
  });
  return { names, pot: 0, fees: 0 };
}

/** Total supply across all names. */
export function familySupply(state: FamilyState): number {
  return state.names.reduce((sum, n) => sum + n.supply, 0);
}

/** One price for every name. */
export function familyPrice(state: FamilyState, curve: CurveParams = DEFAULT_CURVE): number {
  return priceAtSupply(familySupply(state), curve);
}

/** Family market cap = price × family supply. The same number for every name. */
export function familyMarketCap(state: FamilyState, curve: CurveParams = DEFAULT_CURVE): number {
  return familyPrice(state, curve) * familySupply(state);
}

function assertName(state: FamilyState, index: number): void {
  if (!Number.isInteger(index) || index < 0 || index >= state.names.length) {
    throw new Error(`Name ${index} is outside this family (size ${state.names.length}).`);
  }
}

/* ---------- buy ---------- */

/** Preview a buy of one name WITHOUT changing state. */
export function quoteFamilyBuy(
  state: FamilyState,
  nameIndex: number,
  amountUsd: number,
  curve: CurveParams = DEFAULT_CURVE,
): FamilyBuyQuote {
  checkCurve(curve);
  assertName(state, nameIndex);
  if (!Number.isFinite(amountUsd) || !(amountUsd > 0)) {
    throw new Error("Buy amount must be positive.");
  }
  const supplyBefore = familySupply(state);
  if (supplyBefore >= curve.cap) throw new Error("This family is full.");

  const feeRate = curve.feeBps / 10_000;
  const areaBefore = areaUnderCurve(supplyBefore, curve);
  let netUsed = amountUsd * (1 - feeRate);
  let supplyAfter = supplyForArea(areaBefore + netUsed, curve);
  let fillsFamily = false;

  if (supplyAfter >= curve.cap) {
    supplyAfter = curve.cap;
    netUsed = areaUnderCurve(curve.cap, curve) - areaBefore;
    fillsFamily = true;
  }

  const grossSpent = netUsed / (1 - feeRate);
  const fee = grossSpent - netUsed;
  const tokensOut = supplyAfter - supplyBefore;
  const priceBefore = priceAtSupply(supplyBefore, curve);
  const priceAfter = priceAtSupply(supplyAfter, curve);

  return {
    nameIndex,
    grossSpent,
    fee,
    netToPot: netUsed,
    refund: amountUsd - grossSpent,
    tokensOut,
    priceBefore,
    priceAfter,
    avgFillPrice: tokensOut > 0 ? netUsed / tokensOut : 0,
    priceImpact: priceBefore > 0 ? priceAfter / priceBefore - 1 : 0,
    fillsFamily,
  };
}

/** Execute a buy. Returns a new state; the old one is not changed. */
export function executeFamilyBuy(
  state: FamilyState,
  nameIndex: number,
  amountUsd: number,
  curve: CurveParams = DEFAULT_CURVE,
): { state: FamilyState; quote: FamilyBuyQuote } {
  const quote = quoteFamilyBuy(state, nameIndex, amountUsd, curve);
  const next: FamilyState = {
    names: state.names.map((n, i) =>
      i === nameIndex ? { ...n, supply: n.supply + quote.tokensOut } : { ...n },
    ),
    pot: state.pot + quote.netToPot,
    fees: state.fees + quote.fee,
  };
  return { state: next, quote };
}

/* ---------- sell ---------- */

/** Preview a sell of one name WITHOUT changing state. No fee on sells. */
export function quoteFamilySell(
  state: FamilyState,
  nameIndex: number,
  amountTokens: number,
  curve: CurveParams = DEFAULT_CURVE,
): FamilySellQuote {
  checkCurve(curve);
  assertName(state, nameIndex);
  if (!Number.isFinite(amountTokens) || !(amountTokens > 0)) {
    throw new Error("Sell amount must be positive.");
  }
  const name = state.names[nameIndex];
  if (amountTokens > name.supply * (1 + 1e-9) + 1e-9) {
    throw new Error("Sell exceeds the supply of this name.");
  }
  const tokensSold = Math.min(amountTokens, name.supply);
  const supplyBefore = familySupply(state);
  const supplyAfter = supplyBefore - tokensSold;
  const priceBefore = priceAtSupply(supplyBefore, curve);
  const priceAfter = priceAtSupply(supplyAfter, curve);
  // Straight-line curve: tokens sold × average of the two prices.
  const usdOut = Math.min(tokensSold * ((priceBefore + priceAfter) / 2), state.pot);

  return {
    nameIndex,
    tokensSold,
    usdOut,
    priceBefore,
    priceAfter,
    avgSellPrice: tokensSold > 0 ? usdOut / tokensSold : 0,
    priceImpact: priceBefore > 0 ? priceAfter / priceBefore - 1 : 0,
  };
}

/** Execute a sell: burns the name and pays out of the shared pot. */
export function executeFamilySell(
  state: FamilyState,
  nameIndex: number,
  amountTokens: number,
  curve: CurveParams = DEFAULT_CURVE,
): { state: FamilyState; quote: FamilySellQuote } {
  const quote = quoteFamilySell(state, nameIndex, amountTokens, curve);
  const next: FamilyState = {
    names: state.names.map((n, i) =>
      i === nameIndex ? { ...n, supply: Math.max(0, n.supply - quote.tokensSold) } : { ...n },
    ),
    pot: state.pot - quote.usdOut,
    fees: state.fees,
  };
  return { state: next, quote };
}

/* ---------- swap between names (1:1) ---------- */

/** Burn one name and mint another at 1:1. Family supply, pot and price do not change. */
export function executeFamilySwap(
  state: FamilyState,
  fromIndex: number,
  toIndex: number,
  amountTokens: number,
): { state: FamilyState } {
  assertName(state, fromIndex);
  assertName(state, toIndex);
  if (fromIndex === toIndex) throw new Error("Pick two different names to swap.");
  if (!Number.isFinite(amountTokens) || !(amountTokens > 0)) {
    throw new Error("Swap amount must be positive.");
  }
  const from = state.names[fromIndex];
  if (amountTokens > from.supply * (1 + 1e-9) + 1e-9) {
    throw new Error("Swap exceeds the supply of this name.");
  }
  const moved = Math.min(amountTokens, from.supply);
  return {
    state: {
      names: state.names.map((n, i) => {
        if (i === fromIndex) return { ...n, supply: n.supply - moved };
        if (i === toIndex) return { ...n, supply: n.supply + moved };
        return { ...n };
      }),
      pot: state.pot,
      fees: state.fees,
    },
  };
}

/* ---------- graduation ---------- */

export type GraduationStatus = "active" | "graduating" | "graduated";

/**
 * Where the family stands against the graduation threshold (family market cap).
 * What happens to each name after graduating is still an open design question;
 * this engine keeps trading on the curve.
 */
export function graduationStatus(
  state: FamilyState,
  curve: CurveParams = DEFAULT_CURVE,
): GraduationStatus {
  const cap = familyMarketCap(state, curve);
  if (cap >= GRADUATION_THRESHOLD_USD) return "graduated";
  if (cap >= GRADUATION_THRESHOLD_USD * GRADUATING_FRACTION) return "graduating";
  return "active";
}

/** 0 to 1+ progress toward the graduation threshold. */
export function graduationProgress(
  state: FamilyState,
  curve: CurveParams = DEFAULT_CURVE,
): number {
  return familyMarketCap(state, curve) / GRADUATION_THRESHOLD_USD;
}

/* ---------- safety check ---------- */

/** The pot must equal the area under the curve, and supply must stay within the cap. */
export function checkFamilyInvariant(
  state: FamilyState,
  curve: CurveParams = DEFAULT_CURVE,
): { ok: boolean; expectedPot: number; potError: number } {
  const supply = familySupply(state);
  const expectedPot = areaUnderCurve(supply, curve);
  const potError = Math.abs(state.pot - expectedPot);
  const ok =
    potError <= Math.max(1e-6, expectedPot * 1e-9) &&
    supply <= curve.cap * (1 + 1e-12) &&
    state.names.every((n) => n.supply >= 0);
  return { ok, expectedPot, potError };
}