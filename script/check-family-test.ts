import {
  checkFamilyInvariant,
  createFamily,
  executeFamilyBuy,
  executeFamilySell,
  executeFamilySwap,
  familyPrice,
  familySupply,
  quoteFamilyBuy,
  type CurveParams,
} from "../lib/family";

// Same curve as the docs example, fees off so the numbers match the page.
const curve: CurveParams = {
  startPrice: 0.000005,
  endPrice: 0.00005,
  cap: 1_000_000_000,
  feeBps: 0,
};

let failures = 0;

function near(label: string, actual: number, expected: number, tolerance: number): void {
  const ok = Math.abs(actual - expected) <= tolerance;
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}: ${actual} (expected about ${expected})`);
  if (!ok) failures += 1;
}

let family = createFamily([
  { name: "POOF", ticker: "POOF" },
  { name: "POOF AI", ticker: "POOFAI" },
  { name: "POOF 24/7", ticker: "POOF247" },
]);

// Trader A buys $100 of POOF.
const a = executeFamilyBuy(family, 0, 100, curve);
family = a.state;
near("Trader A tokens (POOF)", a.quote.tokensOut, 18_465_598, 2_000);

// Trader B buys $5,000 of POOF AI.
const b = executeFamilyBuy(family, 1, 5000, curve);
family = b.state;
near("Trader B tokens (POOF AI)", b.quote.tokensOut, 359_312_180, 2_000);
near("Family supply after B", familySupply(family), 377_777_778, 2_000);
near("Price after B (same for all names)", familyPrice(family, curve), 0.000022, 1e-9);

// Trader A sells everything.
const sellA = executeFamilySell(family, 0, a.quote.tokensOut, curve);
family = sellA.state;
near("Trader A receives (USD)", sellA.quote.usdOut, 398.57, 0.02);
near("Price after A sells", familyPrice(family, curve), 0.0000211691, 5e-10);

// Swap 1:1 between names: supply and price must not move.
const supplyBefore = familySupply(family);
const priceBefore = familyPrice(family, curve);
family = executeFamilySwap(family, 1, 2, 1_000_000).state;
near("Supply unchanged after swap", familySupply(family), supplyBefore, 0.001);
near("Price unchanged after swap", familyPrice(family, curve), priceBefore, 1e-15);

// The pot must always equal the area under the curve.
const inv = checkFamilyInvariant(family, curve);
console.log(`${inv.ok ? "PASS" : "FAIL"}  Pot matches the curve (error ${inv.potError})`);
if (!inv.ok) failures += 1;

// Cap: a huge buy stops at 1B family supply and refunds the rest.
const full = quoteFamilyBuy(createFamily([{ name: "POOF", ticker: "POOF" }]), 0, 1_000_000, curve);
near("Cap: tokens bought", full.tokensOut, 1_000_000_000, 1);
near("Cap: USD spent", full.grossSpent, 27_500, 0.01);
near("Cap: refund", full.refund, 972_500, 0.01);

if (failures > 0) throw new Error(`${failures} check(s) failed`);
console.log("All checks passed.");