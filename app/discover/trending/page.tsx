"use client";

import { useEffect, useMemo, useState } from "react";
import { FAMILIES } from "@/lib/mock";
import { filterByStatus, sortFamilies, type SortKey, type StatusFilter } from "@/lib/discover";
import { FamilyCards, FamilyTable } from "@/components/FamilyList";
import DiscoverControls from "@/components/DiscoverControls";

const FILTERS = [
  { key: "24h", label: "Last 24 hours" },
  { key: "7d", label: "Last 7 days" },
  { key: "30d", label: "Last 30 days" },
] as const;

export default function TrendingPage() {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["key"]>("24h");
  const [sort, setSort] = useState<SortKey>("gainers");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
  }, []);

  // Families are served on-chain once the contracts deploy.
  const items = useMemo(() => {
    const base =
      now === null
        ? [...FAMILIES]
        : (() => {
            const windowMs =
              filter === "24h" ? 24 * 3600 * 1000 : filter === "7d" ? 7 * 24 * 3600 * 1000 : 30 * 24 * 3600 * 1000;
            return FAMILIES.filter((n) => now - new Date(n.createdAt).getTime() <= windowMs);
          })();
    return sortFamilies(filterByStatus(base, status), sort);
  }, [filter, sort, status, now]);

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold sm:text-3xl">Trending</h1>
        </div>
        <div className="flex gap-1 rounded-lg border p-1" style={{ borderColor: "var(--line)", background: "var(--bg-2)" }} role="tablist" aria-label="Time filter">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              role="tab"
              aria-selected={filter === f.key}
              onClick={() => setFilter(f.key)}
              className="whitespace-nowrap rounded-md px-3 py-1.5 text-[13px] font-semibold"
              style={
                filter === f.key
                  ? { color: "var(--text)", background: "var(--surface-2)", boxShadow: "inset 0 0 0 1px var(--line-2)" }
                  : { color: "var(--text-2)" }
              }
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <DiscoverControls sort={sort} onSortChange={setSort} status={status} onStatusChange={setStatus} />

      {items.length === 0 ? (
        <p className="text-sm" style={{ color: "var(--text-2)" }}>
          No families yet. Launch the first one to open this board.
        </p>
      ) : (
        <>
          <FamilyTable items={items} />
          <FamilyCards items={items} />
        </>
      )}
    </div>
  );
}
