import { graduationStatus, narrativeStartCap, type Narrative } from "./mock";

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

/* ---------- graduation-status filter ---------- */

export type StatusFilter = "all" | "bonding" | "graduating" | "graduated";

export const STATUS_FILTERS: { key: StatusFilter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "bonding", label: "Bonding" },
  { key: "graduating", label: "Graduating" },
  { key: "graduated", label: "Graduated" },
];

export function filterByStatus(items: Narrative[], status: StatusFilter): Narrative[] {
  if (status === "all") return items;
  return items.filter((n) => graduationStatus(n) === status);
}

export function sortNarratives(items: Narrative[], sort: SortKey): Narrative[] {
  const arr = [...items];
  switch (sort) {
    case "mcap":
      return arr.sort((a, b) => narrativeStartCap(b) - narrativeStartCap(a));
    case "volume":
      return arr.sort((a, b) => b.volume24h - a.volume24h);
    case "holders":
      return arr.sort((a, b) => b.holders - a.holders);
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
