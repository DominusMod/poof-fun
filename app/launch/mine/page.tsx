"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { draftToFamily, loadLaunches, type LaunchDraft } from "@/lib/launches";
import { FamilyCards, FamilyTable } from "@/components/FamilyList";
import { Card, EmptyState, PrimaryButton } from "@/components/ui";

export default function MinePage() {
  const [drafts, setDrafts] = useState<LaunchDraft[] | null>(null);

  useEffect(() => {
    setDrafts(loadLaunches());
  }, []);

  const items = (drafts ?? []).map(draftToFamily);

  return (
    <div>
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold sm:text-3xl">My launches</h1>
        <p className="mt-1 text-sm" style={{ color: "var(--text-2)" }}>
          Families launched from this browser.
        </p>
      </div>

      {drafts === null ? (
        <Card>
          <div className="p-5 text-sm" style={{ color: "var(--text-2)" }}>Loading…</div>
        </Card>
      ) : items.length === 0 ? (
        <Card>
          <EmptyState
            title="No launches yet"
            body="Create your first family — pick a chain, name it, and add up to 10 names with tickers."
            action={
              <Link href="/launch/create">
                <PrimaryButton>Launch a family</PrimaryButton>
              </Link>
            }
          />
        </Card>
      ) : (
        <>
          <FamilyTable items={items} />
          <FamilyCards items={items} />
        </>
      )}
    </div>
  );
}
