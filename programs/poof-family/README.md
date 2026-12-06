# poof-family — Solana program

The on-chain half of poof.fun token families. Anchor 0.30, devnet first.

> **First draft.** Needs `anchor build`, devnet testing and a security audit
> before it holds real money.

## What it does

- `initialize_family(name, mints[], start_price, end_price, cap, fee_bps)` —
  stores the family, creates the vault, and hands each mint's authority to the
  family PDA.
- `buy(name_index, amount_lamports)` — moves the buyer's SOL into the vault,
  sends the fee to the treasury, mints the chosen name.
- `sell(name_index, amount_tokens)` — burns the name and pays out of the vault.
- `swap(from, to, amount)` — burns one name, mints another 1:1. Supply and
  price do not change.

Curve math lives in `src/curve.rs` and mirrors `lib/family.ts`.

## Deploy to devnet — step by step

Run these on a machine with Rust + Solana CLI + Anchor (not the web codespace).

```bash
# 1. Toolchain
sh -c "$(curl -sSfL https://release.anza.xyz/stable/install)"   # Solana CLI
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh  # Rust
cargo install --git https://github.com/coral-xyz/anchor avm --force
avm install 0.30.1 && avm use 0.30.1

# 2. Wallet + devnet SOL
solana-keygen new -o ~/.config/solana/id.json   # skip if you have one
solana config set --url devnet
solana airdrop 2

# 3. Build
cd programs/poof-family/../..   # repo root (where Anchor.toml lives)
anchor build

# 4. Deploy
anchor deploy --provider.cluster devnet
```

`anchor build` prints the program ID. Copy it into:

- `Anchor.toml` → `[programs.devnet] poof_family = "<ID>"`
- `declare_id!("<ID>")` in `src/lib.rs`
- Vercel env → `NEXT_PUBLIC_POOF_PROGRAM_ID=<ID>`
- Vercel env → `NEXT_PUBLIC_TREASURY_SOLANA=<your treasury pubkey>`

Then rebuild and redeploy the web app. `lib/program.ts` switches from
simulation to the real transaction path once the program ID is set.

## Still to do

- Client must create the mints + metadata before calling `initialize_family`
  (already done in `lib/program.ts`).
- Add the program's `initialize`/`buy`/`sell`/`swap` instructions to the
  transaction builder in `lib/program.ts` using the generated IDL.
- Tests in `tests/` (Anchor mocha) for the curve, fees and vault solvency.
- Audit.
