"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { draftToFamily, getLaunch } from "@/lib/launches";
import { familyStateOf, getFamily, type Family } from "@/lib/mock";
import { familyPrice, familySupply, fillProgress } from "@/lib/family";
import { familyMcap, familyStatusOf, STATUS_LABEL } from "@/lib/discover";
import { CHAINS } from "@/lib/protocol";
import { fmtPrice, fmtTokens, fmtUsd } from "@/lib/format";
import TradePanel from "./TradePanel";
import { Card, Chip, EmptyState, PrimaryButton } from "@/components/ui";

export default function DraftResolver({ slug }: { slug: string }) {
  const [family, setFamily] = useState<Family | null | undefined>(undefined);

  useEffect(() => {
    const fromMock = getFamily(slug);
    if (fromMock) {
      setFamily(fromMock);
      return;
    }
    const draft = getLaunch(slug);
    setFamily(draft ? draftToFamily(draft) : null);
  }, [slug]);

  if (family === undefined) {
    return (
      <Card>
        <div className="p-5 text-sm" style={{ color: "var(--text-2)" }}>Loading family…</div>
      </Card>
    );
  }

  if (family === null) {
    return (
      <Card>
        <EmptyState
          title="Family not found"
          body="This family does not exist yet. Launch it to open its trading page."
          action={
            <Link href="/discover/trending">
              <PrimaryButton>Back to Discover</PrimaryButton>
            </Link>
          }
        />
      </Card>
    );
  }

  const state = familyStateOf(family);
  const status = familyStatusOf(family);
  const fill = Math.round(fillProgress(state) * 100);

  return (
    <div>
      <Link href="/discover/trending" className="text-sm font-semibold" style={{ color: "var(--text-3)" }}>
        {"←"} Discover
      </Link>
      <div className="mb-6 mt-2">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="font-display text-2xl font-bold sm:text-3xl">{family.name}</h1>
          <Chip>{CHAINS[family.chain].label}</Chip>
          <Chip color={status === "full" ? "var(--up)" : undefined}>{STATUS_LABEL[status]}</Chip>
        </div>
        <p className="mt-1 max-w-2xl text-sm" style={{ color: "var(--text-2)" }}>
          {family.description}
        </p>
        <div className="tnum mt-2 text-[13px]" style={{ color: "var(--text-3)" }}>
          {family.names.length} {family.names.length === 1 ? "name" : "names"} · one price{" "}
          {fmtPrice(familyPrice(state))} · supply {fmtTokens(familySupply(state))} ({fill}% of 1B) ·
          market cap {fmtUsd(familyMcap(family))} · 24h vol {fmtUsd(family.volume24h)}
        </div>
      </div>

      <div className="mt-5">
        <TradePanel key={family.slug} initial={state} chain={family.chain} />
      </div>
    </div>
  );
}
