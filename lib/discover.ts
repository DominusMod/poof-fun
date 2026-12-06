import { familyMarketCap, familyStatus, type FamilyStatus } from "./family";
import { familyHolders, familyStateOf, type Family } from "./mock";

/* ---------- list sorting ---------- */

export type SortKey = "mcap" | "volume" | "holders" | "gainers" | "losers" | "newest";

export const SORT_OPTIONS: { key: SortKey; label: string }[] = [
  { key: "mcap", label: "Market cap" },
  { key: "volume", label: "24h volume" },
  { key: "holders", label: "Most holders" },
  { key: "gainers", label: "Gainers" },
  { key: "losers", label: "Losers" },
  { key: "newest", label: "Newest" },
];

/* ---------- fill-status filter ---------- */

export type StatusFilter = "all" | FamilyStatus;

export const STATUS_FILTERS: { key: StatusFilter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "active", label: "Active" },
  { key: "full", label: "Full" },
];

export const STATUS_LABEL: Record<FamilyStatus, string> = {
  active: "Active",
  full: "Full",
};

/** Family market cap: one price × one family supply, the same for every name. */
export function familyMcap(f: Family): number {
  return familyMarketCap(familyStateOf(f));
}

export function familyStatusOf(f: Family): FamilyStatus {
  return familyStatus(familyStateOf(f));
}

export function filterByStatus(items: Family[], status: StatusFilter): Family[] {
  if (status === "all") return items;
  return items.filter((f) => familyStatusOf(f) === status);
}

export function sortFamilies(items: Family[], sort: SortKey): Family[] {
  const arr = [...items];
  switch (sort) {
    case "mcap":
      return arr.sort((a, b) => familyMcap(b) - familyMcap(a));
    case "volume":
      return arr.sort((a, b) => b.volume24h - a.volume24h);
    case "holders":
      return arr.sort((a, b) => familyHolders(b) - familyHolders(a));
    case "gainers":
      return arr.sort((a, b) => b.change24h - a.change24h);
    case "losers":
      return arr.sort((a, b) => a.change24h - b.change24h);
    case "newest":
      return arr.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );
  }
}
