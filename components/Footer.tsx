import Link from "next/link";

export default function Footer() {
  return (
    <footer className="mt-16 border-t" style={{ borderColor: "var(--line)" }}>
      <div className="wrap py-8">
        <div className="flex flex-wrap items-center gap-4">
          <span className="font-display brand-glow">poof.fun</span>
          <nav className="ml-auto flex flex-wrap gap-4 text-[13px]" aria-label="Footer">
            <Link href="/terms" style={{ color: "var(--text-2)" }}>Terms of use</Link>
          </nav>
        </div>
        <p className="disclaimer-glow mx-auto mt-3 max-w-3xl text-center text-[13px] leading-relaxed">
          poof.fun does not guarantee gains, trade with caution.
        </p>
      </div>
      <style>{`
        /* Bold Times New Roman disclaimer with a slow shine travelling through it. */
        .disclaimer-glow {
          font-family: "Times New Roman", Times, Georgia, serif;
          font-weight: 700;
          background-image: linear-gradient(
            105deg,
            var(--text) 25%,
            #ffffff 42%,
            var(--tok-b) 50%,
            #ffffff 58%,
            var(--text) 75%
          );
          background-size: 250% 100%;
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
          animation: disclaimer-glow 5s ease-in-out infinite;
        }
        @keyframes disclaimer-glow {
          0%,
          100% {
            background-position: 110% 0;
          }
          50% {
            background-position: -10% 0;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .disclaimer-glow {
            animation: none;
          }
        }
      `}</style>
    </footer>
  );
}
