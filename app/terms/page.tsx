import type { Metadata } from "next";
import { Card, CardHead } from "@/components/ui";

export const metadata: Metadata = {
  title: "Terms of use — poof.fun",
  description: "Terms of use for poof.fun, a Solana multi-token memecoin launchpad concept.",
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="font-display text-2xl font-bold sm:text-3xl">Terms of use</h1>
      <p className="mt-1 text-sm" style={{ color: "var(--text-2)" }}>
        Last updated November 2026. poof.fun is a concept interface — read these before trading.
      </p>

      <div className="mt-6 flex flex-col gap-5">
        <Card>
          <CardHead title="1. What poof.fun is" />
          <div className="p-4 text-sm leading-relaxed sm:p-5" style={{ color: "var(--text-2)" }}>
            <p>
              poof.fun is a Solana multi-token memecoin launchpad concept. One narrative launches a
              basket of up to three independent tokens with coordinated buying. Nothing here is a
              finished product, and on-chain functionality is simulated until the program is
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
              Nothing on this site — prices, previews, graduation progress, or documentation — is
              financial advice. Do your own research and consult a qualified professional before
              making decisions.
            </p>
          </div>
        </Card>

        <Card>
          <CardHead title="4. Simulation" />
          <div className="p-4 text-sm leading-relaxed sm:p-5" style={{ color: "var(--text-2)" }}>
            <p>
              Until the Solana program is deployed, trades and launches shown here are simulated
              locally in your browser. Simulated balances, prices, and rewards have no real-world
              value and do not move real funds.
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
      </div>
    </div>
  );
}
