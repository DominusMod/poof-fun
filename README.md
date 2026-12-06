# poof.fun — one narrative, one price

poof.fun is a token-family memecoin launchpad concept. A creator launches a family of up to 10
names that share one price, one supply count and one pot of money. The price is calculated only
from family supply (all names added together), so every name always trades at the same price: a
buy of any name moves all names, and a sell of any name pays out of the same shared pot. Holders
can swap one name for another at 1:1 without moving supply or price.

A family lives on one chain — Solana or Robinhood Chain. Family supply is capped at 1B across all
names, not 1B each.

**Concept stage, simulation only.** No contracts are deployed and no real funds move through
this interface. What happens to a full family, per-name DEX pools and the fee model are open
design questions.

## Run it

```bash
npm install
npm run dev -- --port 3000 --hostname 0.0.0.0
```

Then open the forwarded port 3000. Requires Node 20+.

## Test the engine

```bash
npm run test:family
```

Runs the POOF family example from the docs against `lib/family.ts`.

## Structure

- `app/` — Next.js routes: Discover, Launch, family pages, Portfolio, Docs
- `components/` — shared header, footer, wallet button, UI primitives
- `lib/family.ts` — family curve math as pure functions (replaceable by real contracts later)
- `lib/protocol.ts` — the single source of truth for family parameters and chains
- `lib/mock.ts` — mock families and holdings
- `content/docs/` — docs pages as markdown, rendered by the shared docs layout
