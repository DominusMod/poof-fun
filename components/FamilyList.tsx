import Link from "next/link";
import { familyPrice, familySupply, fillProgress, type FamilyStatus } from "@/lib/family";
import { familyMcap, familyStatusOf, STATUS_LABEL } from "@/lib/discover";
import { familyHolders, familyStateOf, type Family } from "@/lib/mock";
import { fmtPct, fmtPrice, fmtTokens, fmtUsd } from "@/lib/format";

const STATUS_COLOR: Record<FamilyStatus, string> = {
  active: "var(--text-3)",
  full: "var(--up)",
};

/** Fill pill: Active / Full. */
export function FamilyStatusBadge({ f }: { f: Family }) {
  const s = familyStatusOf(f);
  return (
    <span
      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-bold"
      style={{ borderColor: "var(--line-2)", color: STATUS_COLOR[s] }}
      title={`Family supply ${Math.round(fillProgress(familyStateOf(f)) * 100)}% of the 1B cap`}
    >
      <span
        className="inline-block h-1.5 w-1.5 rounded-full"
        style={{ background: STATUS_COLOR[s] }}
        aria-hidden
      />
      {STATUS_LABEL[s]}
    </span>
  );
}

/** Thin bar showing how full the family is (family supply / 1B). */
export function FillBar({ f }: { f: Family }) {
  const pct = Math.round(fillProgress(familyStateOf(f)) * 100);
  const s = familyStatusOf(f);
  return (
    <div
      className="h-1 w-full overflow-hidden rounded-full"
      style={{ background: "var(--surface-2)" }}
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={`Family fill ${pct}%`}
      title={`${pct}% of the 1B family cap`}
    >
      <div className="h-full rounded-full" style={{ width: `${pct}%`, background: STATUS_COLOR[s] }} />
    </div>
  );
}

function NameCount({ f }: { f: Family }) {
  const count = f.names.length;
  return (
    <span
      className="tnum inline-flex min-w-8 items-center justify-center rounded-full border px-2.5 py-0.5 text-xs font-bold"
      style={{ borderColor: "var(--line-2)", color: "var(--text)" }}
      title={`${count} ${count === 1 ? "name" : "names"} in this family`}
    >
      {count}
    </span>
  );
}

/** Desktop table (hidden on small screens). */
export function FamilyTable({ items }: { items: Family[] }) {
  return (
    <div className="hidden overflow-x-auto rounded-lg border md:block" style={{ borderColor: "var(--line)", background: "var(--surface)" }}>
      <table className="data w-full border-collapse text-[13.5px]">
        <thead>
          <tr style={{ color: "var(--text)" }}>
            <th className="px-3 py-2.5 text-left text-sm font-bold">Family</th>
            <th className="px-3 py-2.5 text-left text-sm font-bold">Names</th>
            <th className="px-3 py-2.5 text-left text-sm font-bold">Status</th>
            <th className="px-3 py-2.5 text-right text-sm font-bold">Price</th>
            <th className="px-3 py-2.5 text-right text-sm font-bold">Holders</th>
            <th className="px-3 py-2.5 text-right text-sm font-bold">Market cap</th>
            <th className="px-3 py-2.5 text-right text-sm font-bold">24h vol</th>
            <th className="px-3 py-2.5 text-right text-sm font-bold">24h</th>
          </tr>
        </thead>
        <tbody>
          {items.map((f) => (
            <tr key={f.slug} className="border-t" style={{ borderColor: "var(--line)" }}>
              <td className="px-3 py-3">
                <Link href={`/narrative/${f.slug}`} className="font-semibold hover:underline" style={{ color: "var(--text)" }}>
                  {f.name}
                </Link>
                <div className="text-xs" style={{ color: "var(--text-3)" }}>
                  {f.names.map((n) => n.ticker).join(" · ")}
                </div>
              </td>
              <td className="px-3 py-3">
                <NameCount f={f} />
              </td>
              <td className="px-3 py-3">
                <div className="flex min-w-28 flex-col gap-1.5">
                  <FamilyStatusBadge f={f} />
                  <FillBar f={f} />
                </div>
              </td>
              <td className="tnum px-3 py-3 text-right">{fmtPrice(familyPrice(familyStateOf(f)))}</td>
              <td className="tnum px-3 py-3 text-right">{familyHolders(f).toLocaleString("en-US")}</td>
              <td className="tnum px-3 py-3 text-right">{fmtUsd(familyMcap(f))}</td>
              <td className="tnum px-3 py-3 text-right">{fmtUsd(f.volume24h)}</td>
              <td
                className="tnum px-3 py-3 text-right font-semibold"
                style={{ color: f.change24h >= 0 ? "var(--up)" : "var(--down)" }}
              >
                {fmtPct(f.change24h)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Stacked cards for phones. */
export function FamilyCards({ items }: { items: Family[] }) {
  return (
    <div className="flex flex-col gap-3 md:hidden">
      {items.map((f) => (
        <Link
          key={f.slug}
          href={`/narrative/${f.slug}`}
          className="rounded-lg border p-4"
          style={{ borderColor: "var(--line)", background: "var(--surface)" }}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-display text-[15px] font-semibold">{f.name}</span>
            <span
              className="tnum text-sm font-semibold"
              style={{ color: f.change24h >= 0 ? "var(--up)" : "var(--down)" }}
            >
              {fmtPct(f.change24h)}
            </span>
          </div>
          <div className="mt-1 flex items-center gap-2 text-xs" style={{ color: "var(--text-3)" }}>
            <NameCount f={f} />
            <span>{f.names.map((n) => n.ticker).join(" · ")}</span>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <FamilyStatusBadge f={f} />
            <span className="tnum text-xs" style={{ color: "var(--text-3)" }}>
              {fmtPrice(familyPrice(familyStateOf(f)))} · {fmtUsd(familyMcap(f))}
            </span>
          </div>
          <div className="mt-2">
            <FillBar f={f} />
          </div>
          <div className="mt-3 flex items-center justify-between text-[13px]">
            <span style={{ color: "var(--text-3)" }}>
              Holders <span className="tnum font-semibold" style={{ color: "var(--text)" }}>{familyHolders(f).toLocaleString("en-US")}</span>
            </span>
            <span style={{ color: "var(--text-3)" }}>
              Supply <span className="tnum font-semibold" style={{ color: "var(--text)" }}>{fmtTokens(familySupply(familyStateOf(f)))}</span>
            </span>
            <span style={{ color: "var(--text-3)" }}>
              Vol <span className="tnum font-semibold" style={{ color: "var(--text)" }}>{fmtUsd(f.volume24h)}</span>
            </span>
          </div>
        </Link>
      ))}
    </div>
  );
}
