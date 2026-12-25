import type { UserPosition } from "@/program-hooks/userPositions";
import { Plus, Minus } from "lucide-react";
import { Link } from "react-router-dom";
import { PairLogos, InfoHint } from "@/global/brutal";

interface PoolCardProps {
  pool: UserPosition;
}

export function PoolCard({ pool }: PoolCardProps) {
  const share = pool.shareOfPool || 0;

  return (
    <article className="panel group flex flex-col transition-[border-color,box-shadow] hover:border-primary hover:shadow-hard">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 border-b-2 border-border p-4">
        <div className="flex min-w-0 items-center gap-3">
          <PairLogos a={pool.tokenA} b={pool.tokenB} size={36} />
          <h3 className="truncate text-lg font-bold tracking-tight text-foreground">
            {pool.tokenA.symbol}
            <span className="text-muted-foreground">/</span>
            {pool.tokenB.symbol}
          </h3>
        </div>
        <span className="num shrink-0 border-2 border-border px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
          {pool.feeTier / 100}%
        </span>
      </div>

      {/* Position */}
      {pool.lpTokenBalance > 0 && (
        <div className="flex-1 p-4">
          <p className="eyebrow flex items-center gap-1.5">
            Your LP tokens
            <InfoHint text="LP tokens are your receipt for the liquidity you added. Burn them to withdraw your share of both reserves, fees included." />
          </p>
          <p className="num mt-2 truncate text-3xl font-bold text-foreground">
            {pool.lpTokenBalance}
          </p>

          <div className="mt-5">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="eyebrow">Pool share</span>
              <span className="num text-sm font-bold text-primary">
                {share.toFixed(2)}%
              </span>
            </div>
            <div className="h-2.5 border-2 border-border bg-background">
              <div
                className="h-full bg-primary"
                style={{ width: `${Math.min(100, Math.max(share, share > 0 ? 1 : 0))}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="grid grid-cols-2 border-t-2 border-border">
        <Link
          to={`/pool/add/${pool.poolId}`}
          className={`flex h-12 items-center justify-center gap-2 bg-primary font-mono text-xs font-bold uppercase tracking-[0.12em] text-primary-foreground transition-colors hover:bg-accent ${
            pool.lpTokenBalance > 0 ? "" : "col-span-2"
          }`}
        >
          <Plus className="h-4 w-4" />
          Add
        </Link>
        {pool.lpTokenBalance > 0 && (
          <Link
            to={`/pool/withdraw/${pool.poolId}`}
            className="flex h-12 items-center justify-center gap-2 border-l-2 border-border font-mono text-xs font-bold uppercase tracking-[0.12em] text-foreground transition-colors hover:bg-secondary"
          >
            <Minus className="h-4 w-4" />
            Remove
          </Link>
        )}
      </div>
    </article>
  );
}
