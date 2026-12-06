"use client";

import { familyPrice, familySupply, fillProgress, type FamilyState } from "@/lib/family";
import { FAMILY_SUPPLY_CAP } from "@/lib/protocol";
import { fmtPrice, fmtTokens, fmtUsd } from "@/lib/format";

const COLORS = ["var(--tok-a)", "var(--tok-b)", "var(--tok-c)"] as const;

const W = 720;
const CARD_H = 64;
const CARD_GAP = 18;
const CARD_MAX = 200;

/**
 * Schematic of a token family: names feed one supply count, the supply sets
 * one price, and the pot pays every sell. Values update as the demo runs.
 */
export default function FamilyDiagram({ state }: { state: FamilyState }) {
  const supply = familySupply(state);
  const price = familyPrice(state);
  const fill = fillProgress(state);
  const full = fill >= 1;

  const n = state.names.length;
  const cardW = Math.min(CARD_MAX, (W - 60 - (n - 1) * CARD_GAP) / n);
  const rowW = n * cardW + (n - 1) * CARD_GAP;
  const startX = (W - rowW) / 2;
  const cardX = (i: number) => startX + i * (cardW + CARD_GAP);

  const barX = 30;
  const barW = W - 60;
  const barY = 132;
  const barH = 30;

  return (
    <svg
      viewBox={`0 -16 ${W} 376`}
      className="w-full"
      role="img"
      aria-label={`Family diagram: ${n} names, family supply ${fmtTokens(supply)} of ${fmtTokens(FAMILY_SUPPLY_CAP)}, price ${fmtPrice(price)}, pot ${fmtUsd(state.pot)}`}
    >
      <defs>
        <marker id="fd-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--text-3)" />
        </marker>
      </defs>

      {/* names — interchangeable at 1:1 */}
      <rect
        x={startX - 10}
        y={6}
        width={rowW + 20}
        height={CARD_H + 20}
        rx={12}
        fill="none"
        stroke="var(--line-2)"
        strokeDasharray="4 4"
      />
      <text x={startX} y={0} fontSize={10} fill="var(--text-3)">
        names — swap any two 1:1, supply and price unchanged
      </text>

      {state.names.map((name, i) => (
        <g key={name.ticker}>
          <rect
            x={cardX(i)}
            y={16}
            width={cardW}
            height={CARD_H}
            rx={10}
            fill="var(--surface-2)"
            stroke="var(--line-2)"
          />
          <circle cx={cardX(i) + 16} cy={36} r={5} fill={COLORS[i % COLORS.length]} />
          <text x={cardX(i) + 28} y={40} fontSize={13} fontWeight={700} fill="var(--text)">
            {name.ticker}
          </text>
          <text x={cardX(i) + 16} y={62} fontSize={11} fill="var(--text-2)">
            {fmtTokens(name.supply)} held
          </text>
          {/* feed into the one supply count */}
          <line
            x1={cardX(i) + cardW / 2}
            y1={16 + CARD_H}
            x2={cardX(i) + cardW / 2}
            y2={barY - 22}
            stroke="var(--line-2)"
            strokeWidth={1.5}
            markerEnd="url(#fd-arrow)"
          />
        </g>
      ))}

      {/* one supply count */}
      <text x={W / 2} y={barY - 8} fontSize={11} textAnchor="middle" fill="var(--text-2)">
        family supply — all names added together
      </text>
      <rect x={barX} y={barY} width={barW} height={barH} rx={8} fill="var(--surface-2)" stroke="var(--line-2)" />
      <rect
        x={barX}
        y={barY}
        width={Math.max(0, barW * fill)}
        height={barH}
        rx={8}
        fill={full ? "var(--up)" : "var(--tok-a)"}
        opacity={0.85}
      />
      <text x={barX + 12} y={barY + 20} fontSize={12} fontWeight={700} fill="var(--text)">
        {fmtTokens(supply)}
      </text>
      <text x={barX + barW - 12} y={barY + 20} fontSize={12} textAnchor="end" fill="var(--text-2)">
        of {fmtTokens(FAMILY_SUPPLY_CAP)} · {(fill * 100).toFixed(1)}%
      </text>

      {/* one price for every name */}
      <line x1={W / 2} y1={barY + barH} x2={W / 2} y2={barY + barH + 18} stroke="var(--line-2)" strokeWidth={1.5} markerEnd="url(#fd-arrow)" />
      <rect x={W / 2 - 150} y={barY + barH + 22} width={300} height={34} rx={17} fill="var(--surface-2)" stroke="var(--line-2)" />
      <text x={W / 2} y={barY + barH + 44} fontSize={13} fontWeight={700} textAnchor="middle" fill="var(--text)">
        price {fmtPrice(price)} — every name
      </text>

      {/* buy adds to the pot, sell is paid from it */}
      <line x1={W / 2 - 14} y1={barY + barH + 64} x2={W / 2 - 14} y2={barY + barH + 104} stroke="var(--line-2)" strokeWidth={1.5} markerEnd="url(#fd-arrow)" />
      <line x1={W / 2 + 14} y1={barY + barH + 104} x2={W / 2 + 14} y2={barY + barH + 64} stroke="var(--line-2)" strokeWidth={1.5} markerEnd="url(#fd-arrow)" />
      <text x={W / 2 - 24} y={barY + barH + 88} fontSize={10} textAnchor="end" fill="var(--text-3)">
        buy: +supply, +pot
      </text>
      <text x={W / 2 + 24} y={barY + barH + 88} fontSize={10} fill="var(--text-3)">
        sell: −supply, paid from pot
      </text>

      {/* the shared pot */}
      <rect x={W / 2 - 170} y={barY + barH + 110} width={340} height={58} rx={10} fill="var(--surface-2)" stroke="var(--line-2)" />
      <text x={W / 2} y={barY + barH + 134} fontSize={13} fontWeight={700} textAnchor="middle" fill="var(--text)">
        pot {fmtUsd(state.pot)}
      </text>
      <text x={W / 2} y={barY + barH + 152} fontSize={10} textAnchor="middle" fill="var(--text-3)">
        the only source of payouts
      </text>
    </svg>
  );
}
