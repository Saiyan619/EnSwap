import { useState } from "react";
import { ChevronDown, AlertTriangle, Plus } from "lucide-react";
import { Link } from "react-router-dom";
import BackgroundGlow from "@/global/BackgroundGlow";
import Navbar from "@/global/Navbar";
import Footer from "@/global/Footer";
import { InfoHint, PageHeader, StatRow, TokenLogo } from "@/global/brutal";
import { cn } from "@/lib/utils";
import { TokenSelectModal } from "@/swap/components/TokenSelectModal";
import { Token } from "@/lib/data";
import { useInitializePool } from "@/program-hooks/initializePool";
import { Spinner } from "@/components/ui/spinner";
import { useAllTokens, useFindDirectPool } from "@/program-hooks/allToken";
import { useWallet } from "@solana/wallet-adapter-react";
import { useWalletModal } from "@solana/wallet-adapter-react-ui";

const feeTiers = [
  { value: 0.01, label: "0.01%", description: "Best for stable pairs" },
  { value: 0.05, label: "0.05%", description: "Best for stable pairs" },
  { value: 0.3, label: "0.3%", description: "Best for most pairs" },
  { value: 1, label: "1%", description: "Best for exotic pairs" },
];

export default function CreatePoolPage() {
  const { initializeNewPool, isPending } = useInitializePool();
  const { tokens } = useAllTokens();
  const [token0, setToken0] = useState<Token | null>(null);
  const [token1, setToken1] = useState<Token | null>(null);
  const [selectedFee, setSelectedFee] = useState(0.3);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectingFor, setSelectingFor] = useState<0 | 1>(0);
  const { connected } = useWallet();
  const { setVisible: openWalletModal } = useWalletModal();
  // Matches the pair in either order (A/B or B/A).
  const { pool: existingPool } = useFindDirectPool(
    token0?.mint ?? null,
    token1?.mint ?? null
  );

  const openTokenModal = (position: 0 | 1) => {
    setSelectingFor(position);
    setModalOpen(true);
  };

  const handleTokenSelect = (token: Token) => {
    if (selectingFor === 0) {
      if (token1 && token.mint.equals(token1.mint)) {
        setToken1(token0);
      }
      setToken0(token);
    } else {
      if (token0 && token.mint.equals(token0.mint)) {
        setToken0(token1);
      }
      setToken1(token);
    }
    setModalOpen(false);
  };

  const isComplete = !!token0 && !!token1 && !existingPool;

  const handleInitializePool = () => {
    if (!token0 || !token1 || existingPool) return;
    const proposedPool = {
      mintAddA: token0.mint.toString(),
      mintAddB: token1.mint.toString(),
      fee: selectedFee,
    };

    initializeNewPool(proposedPool);
  };

  const tokenSlot = (token: Token | null, position: 0 | 1) => (
    <button
      type="button"
      onClick={() => openTokenModal(position)}
      className={cn(
        "flex min-w-0 flex-1 items-center justify-between gap-2 border-2 bg-background p-4 text-left transition-colors hover:border-primary",
        token ? "border-border" : "border-dashed border-border"
      )}
    >
      <div className="flex min-w-0 items-center gap-3">
        {token ? (
          <>
            <TokenLogo src={token.logoURI} symbol={token.symbol} size={32} />
            <span className="truncate text-lg font-bold text-foreground">
              {token.symbol}
            </span>
          </>
        ) : (
          <span className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            Token {position === 0 ? "A" : "B"}
          </span>
        )}
      </div>
      <ChevronDown className="h-5 w-5 shrink-0 text-muted-foreground" />
    </button>
  );

  return (
    <main className="relative flex min-h-screen flex-col">
      <BackgroundGlow />
      <Navbar />

      <div className="mx-auto w-full max-w-xl flex-1 px-4 py-10">
        <PageHeader
          backTo="/pool"
          backLabel="Pools"
          eyebrow="New pool"
          title="Initialize pool"
          description="This pool does not exist yet. You will be the first liquidity provider and will set the starting price."
        />

        {/* Main card */}
        <div className="panel-accent">
          {/* Step 1: pair */}
          <section className="border-b-2 border-border p-6">
            <p className="eyebrow mb-4 flex items-center gap-2">
              <span className="text-primary">01</span> Select pair
            </p>
            <div className="flex items-stretch gap-2">
              {tokenSlot(token0, 0)}
              <span className="flex w-8 shrink-0 items-center justify-center text-muted-foreground">
                <Plus className="h-4 w-4" />
              </span>
              {tokenSlot(token1, 1)}
            </div>
          </section>

          {/* Step 2: fee */}
          <section className="border-b-2 border-border p-6">
            <p className="eyebrow mb-4 flex items-center gap-2">
              <span className="text-primary">02</span> Fee tier
              <InfoHint text="Charged on every swap and paid into the pool for liquidity providers. It can't be changed after the pool is created." />
            </p>
            <div className="grid grid-cols-2 gap-2">
              {feeTiers.map((tier) => {
                const active = selectedFee === tier.value;
                return (
                  <button
                    key={tier.value}
                    type="button"
                    onClick={() => setSelectedFee(tier.value)}
                    className={cn(
                      "border-2 p-4 text-left transition-colors",
                      active
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-background hover:border-foreground"
                    )}
                  >
                    <div className="num text-xl font-bold">{tier.label}</div>
                    <div
                      className={cn(
                        "mt-1 text-xs",
                        active ? "text-primary-foreground/80" : "text-muted-foreground"
                      )}
                    >
                      {tier.description}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Summary + action */}
          <section className="space-y-4 p-6">
            {token0 && token1 && !existingPool && (
              <div className="border-2 border-border px-4 py-2">
                <StatRow label="Pair">
                  {token0.symbol} / {token1.symbol}
                </StatRow>
                <StatRow label="Fee tier">{selectedFee}%</StatRow>
                <StatRow
                  label="Next step"
                  hint="Creating the pool only sets it up. It holds no tokens until someone adds liquidity."
                >
                  Add first liquidity
                </StatRow>
              </div>
            )}

            {existingPool && (
              <div className="flex items-start gap-3 border-2 border-primary bg-primary/10 p-4">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                <div className="text-sm">
                  <p className="mb-1 font-bold text-foreground">
                    A pool for this pair already exists
                  </p>
                  <Link
                    to={`/pool/add/${existingPool.publicKey.toString()}`}
                    className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-primary underline underline-offset-4"
                  >
                    Add liquidity to it instead →
                  </Link>
                </div>
              </div>
            )}

            {!connected ? (
              <button
                type="button"
                onClick={() => openWalletModal(true)}
                className="btn-cta"
              >
                Connect wallet
              </button>
            ) : isPending ? (
              <button type="button" className="btn-cta" disabled>
                <Spinner />
                Submit
              </button>
            ) : (
              <button
                type="button"
                onClick={handleInitializePool}
                disabled={!isComplete}
                className="btn-cta"
              >
                {!token0 || !token1
                  ? "Select tokens"
                  : existingPool
                    ? "Pool already exists"
                    : "Initialize Pool"}
              </button>
            )}
          </section>
        </div>
      </div>

      <Footer />

      <TokenSelectModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        tokens={tokens}
        onSelect={handleTokenSelect}
        selectedToken={
          selectingFor === 0 ? token0 : token1
        }
      />
    </main>
  );
}
