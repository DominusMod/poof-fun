---
title: Token families
group: Token families
demo: true
---

# Token Families

A token family is a group of up to 10 tokens that share one price, one supply count and one pot of money. They differ only in name and ticker. A creator launches the family once and does not have to guess which name will catch on.

## The one rule

**The price belongs to the family, not to one token.**

The contract keeps one number: **family supply**, the total of all names added together. The price is calculated only from that number. More family supply means a higher price, and less means a lower price.

Because of this:
- Every name in the family always has the same price.
- A buy of any name moves the price of all names.
- A sell of any name pays out of the same shared pot.

## Supply rules

- Family supply is capped at **1,000,000,000 (1B)** across all names, not 1B each.
- Each name is its own token with its own contract address. One address cannot hold two names, so a 10-name family has 10 addresses.
- The main name is **#1**. Pasting the main contract address shows only the main token.
- Each name counts its own holders. The family contract adds them up.
- Any holder can swap one name for another at **1:1**. The contract burns one and mints the other, so family supply and price do not change.

## Example: the POOF family

Family: **POOF** (#1), **POOF AI**, **POOF247**.
Example curve: the price starts at $0.000005 and rises by $0.000000045 for every 1 million tokens in the family. Fees are left out to keep the numbers simple.

| Step | What happens | Family supply | Price (all names) |
|---|---|---|---|
| 0 | Family launches | 0 | $0.000005 |
| 1 | Trader A buys $100 of **POOF** and receives about 18.47M POOF | 18.47M | about $0.0000058 |
| 2 | Trader B buys $5,000 of **POOF AI** and receives about 359.31M POOF AI | 377.78M | $0.000022 |
| 3 | Trader A sells all 18.47M POOF and receives about **$398.60** | 359.31M | about $0.0000212 |

What this shows:
- Trader A bought one name and Trader B bought another, but both moved the same price.
- Trader A turned $100 into about $398.60, about 4 times.
- The pot is the only source of payouts. Trader A's profit came from Trader B's money. B still holds 359.31M POOF AI, which the contract would pay about $4,701.41 for, less than the $5,000 B paid in.
- If nobody buys after Trader A, Trader A has nobody to profit from. Profit depends on new money coming in.

## How a launch works

1. **Pick a chain.** The creator chooses Solana or Robinhood Chain. A family lives on one chain.
2. **Name the family.** The creator enters the narrative and 1 to 10 names with tickers. The first is the main token (#1).
3. **Confirm and sign.** The creator reviews the launch summary and signs. One transaction creates the family contract and all the name tokens.
4. **Trading opens.** Traders buy any name at the shared family price. Nothing is pre-minted.
5. **Fill and cap.** Buying continues until family supply reaches 1B. Then the family is full.

## Chains

- **Solana:** one program holds the family and each name is its own token.
- **Robinhood Chain:** a factory contract deploys each name as a standard ERC-20 and one family contract holds the curve.
- **poof.fun's own token (POOF)** launches on Robinhood Chain.

## Got questions?

Reach out on X or contact support at pooffunsupport@gmail.com.
