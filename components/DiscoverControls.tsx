"use client";

import { SORT_OPTIONS, STATUS_FILTERS, type SortKey, type StatusFilter } from "@/lib/discover";

/**
 * Shared Discover list controls: graduation-status chips
 * (All / Bonding / Graduating / Graduated) plus a sort dropdown
 * (Market cap, 24h volume, Most holders, Gainers, Losers, Newest).
 */
export default function DiscoverControls({
  sort,
  onSortChange,
  status,
  onStatusChange,
}: {
  sort: SortKey;
  onSortChange: (s: SortKey) => void;
  status: StatusFilter;
  onStatusChange: (s: StatusFilter) => void;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-center gap-2">
      <div
        className="flex gap-1 rounded-lg border p-1"
        style={{ borderColor: "var(--line)", background: "var(--bg-2)" }}
        role="tablist"
        aria-label="Graduation status"
      >
        {STATUS_FILTERS.map((f) => (
          <button
            key={f.key}
            role="tab"
            aria-selected={status === f.key}
            onClick={() => onStatusChange(f.key)}
            className="whitespace-nowrap rounded-md px-3 py-1.5 text-[13px] font-semibold"
            style={
              status === f.key
                ? {
                    color: "var(--text)",
                    background: "var(--surface-2)",
                    boxShadow: "inset 0 0 0 1px var(--line-2)",
                  }
                : { color: "var(--text-2)" }
            }
          >
            {f.label}
          </button>
        ))}
      </div>
      <label
        className="ml-auto flex items-center gap-2 text-[13px] font-semibold"
        style={{ color: "var(--text-2)" }}
      >
        Sort by
        <select
          value={sort}
          onChange={(e) => onSortChange(e.target.value as SortKey)}
          className="rounded-md border px-3 py-1.5 text-[13px] font-semibold outline-none"
          style={{
            borderColor: "var(--line-2)",
            background: "var(--surface)",
            color: "var(--text)",
          }}
          aria-label="Sort narratives"
        >
          {SORT_OPTIONS.map((o) => (
            <option key={o.key} value={o.key}>
              {o.label}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
