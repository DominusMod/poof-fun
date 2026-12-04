"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { draftToNarrative, getLaunch } from "@/lib/launches";
import { engineFor, FEE_DESTINATION_LABEL, getNarrative, narrativeStartCap, type Narrative } from "@/lib/mock";
import { GraduationBadge, GraduationBar } from "@/components/NarrativeList";
import { fmtUsd } from "@/lib/engine";
import TradePanel from "./TradePanel";
import { Card, EmptyState, PrimaryButton } from "@/components/ui";

export default function DraftResolver({ slug }: { slug: string }) {
  const [narrative, setNarrative] = useState<Narrative | null | undefined>(undefined);

  useEffect(() => {
    const fromMock = getNarrative(slug);
    if (fromMock) {
      setNarrative(fromMock);
      return;
    }
    const draft = getLaunch(slug);
    setNarrative(draft ? draftToNarrative(draft) : null);
  }, [slug]);

  if (narrative === undefined) {
    return (
      <Card>
        <div className="p-5 text-sm" style={{ color: "var(--text-2)" }}>Loading narrative…</div>
      </Card>
    );
  }

  if (narrative === null) {
    return (
      <Card>
        <EmptyState
          title="Narrative not found"
          body="This narrative does not exist yet. Launch it to open its trading page."
          action={
            <Link href="/discover/trending">
              <PrimaryButton>Back to Discover</PrimaryButton>
            </Link>
          }
        />
      </Card>
    );
  }

  const initial = engineFor(narrative);

  return (
    <div>
      <Link href="/discover/trending" className="text-sm font-semibold" style={{ color: "var(--text-3)" }}>
        {"←"} Discover
      </Link>
      <div className="mb-6 mt-2">
        <h1 className="font-display text-2xl font-bold sm:text-3xl">{narrative.name}</h1>
        <p className="mt-1 max-w-2xl text-sm" style={{ color: "var(--text-2)" }}>
          {narrative.description}
        </p>
        <div className="mt-3 flex items-center gap-2">
          <GraduationBadge n={narrative} />
        </div>
        <div className="mt-2 max-w-xs">
          <GraduationBar n={narrative} />
        </div>
        <div className="tnum mt-2 text-[13px]" style={{ color: "var(--text-3)" }}>
          Combined starting cap {fmtUsd(narrativeStartCap(narrative))} {"·"} 24h vol {fmtUsd(narrative.volume24h)}
        </div>
      </div>

      <div className="mt-5">
        <TradePanel
          key={narrative.slug}
          initial={initial}
          feeLabels={narrative.tokens.map((t) => FEE_DESTINATION_LABEL[t.feeDestination])}
        />
      </div>
    </div>
  );
}
