import type { Metadata } from "next";
import { Card, CardHead } from "@/components/ui";

export const metadata: Metadata = {
  title: "Terms of use — poof.fun",
  description: "Terms of use for poof.fun, a token-family memecoin launchpad concept.",
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="font-display text-2xl font-bold sm:text-3xl">Terms of use</h1>
      <p className="mt-1 text-sm" style={{ color: "var(--text-2)" }}>
        Last updated December 2026. poof.fun is a concept interface — read these before trading.
      </p>

      <div className="mt-6 flex flex-col gap-5">
        <Card>
          <CardHead title="1. What poof.fun is" />
          <div className="p-4 text-sm leading-relaxed sm:p-5" style={{ color: "var(--text-2)" }}>
            <p>
              poof.fun is a token-family memecoin launchpad concept. A creator launches a family of
              up to ten names that share one price, one supply count and one pot. Family supply is
              capped at 1,000,000,000 (1B) across all names, not 1B each, and any holder can swap one
              name for another at 1:1. A family lives on Solana or Robinhood Chain. Nothing here is a
              finished product, and on-chain functionality is simulated until the contracts are
              deployed.
            </p>
          </div>
        </Card>

        <Card>
          <CardHead title="2. No guarantees" />
          <div className="p-4 text-sm leading-relaxed sm:p-5" style={{ color: "var(--text-2)" }}>
            <p>
              <strong style={{ color: "var(--text)" }}>
                poof.fun does not guarantee gains, trade with caution.
              </strong>{" "}
              Memecoins are volatile and can lose some or all of their value. Never trade more than
              you can afford to lose.
            </p>
          </div>
        </Card>

        <Card>
          <CardHead title="3. Not financial advice" />
          <div className="p-4 text-sm leading-relaxed sm:p-5" style={{ color: "var(--text-2)" }}>
            <p>
              Nothing on this site — prices, previews, fill progress, or documentation — is
              financial advice. Do your own research and consult a qualified professional before
              making decisions.
            </p>
          </div>
        </Card>

        <Card>
          <CardHead title="4. Simulation" />
          <div className="p-4 text-sm leading-relaxed sm:p-5" style={{ color: "var(--text-2)" }}>
            <p>
              Until the contracts are deployed, trades and launches shown here are simulated
              locally in your browser. Simulated balances and prices have no real-world value and do
              not move real funds.
            </p>
          </div>
        </Card>

        <Card>
          <CardHead title="5. Your responsibility" />
          <div className="p-4 text-sm leading-relaxed sm:p-5" style={{ color: "var(--text-2)" }}>
            <p>
              You are responsible for your wallet, your keys, and your transactions. Double-check
              addresses, amounts, and network before confirming anything on-chain.
            </p>
          </div>
        </Card>

        <Card>
          <CardHead title="6. Got questions?" />
          <div className="p-4 text-sm leading-relaxed sm:p-5" style={{ color: "var(--text-2)" }}>
            <p>
              Reach out on X or contact support at{" "}
              <a href="mailto:pooffunsupport@gmail.com" style={{ color: "var(--text)" }}>
                pooffunsupport@gmail.com
              </a>
              .
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}
