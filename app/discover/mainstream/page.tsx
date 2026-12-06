"use client";

import { useMemo, useState } from "react";
import { FAMILIES } from "@/lib/mock";
import { filterByStatus, sortFamilies, type SortKey, type StatusFilter } from "@/lib/discover";
import { FamilyCards, FamilyTable } from "@/components/FamilyList";
import DiscoverControls from "@/components/DiscoverControls";

export default function MainstreamPage() {
  const [sort, setSort] = useState<SortKey>("mcap");
  const [status, setStatus] = useState<StatusFilter>("all");

  const items = useMemo(
    () => sortFamilies(filterByStatus(FAMILIES, status), sort),
    [sort, status],
  );

  return (
    <div>
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold sm:text-3xl">Mainstream</h1>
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
