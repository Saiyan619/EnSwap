import Navbar from "@/global/Navbar"
import Footer from "@/global/Footer"
import { useGetSinglePool } from "@/program-hooks/getPools";
import { Link, useParams } from "react-router-dom"
import { Plus, Minus, ExternalLink, TrendingUp } from "lucide-react"
import { formatCurrency, formatNumber } from "@/lib/data"
import BackgroundGlow from "@/global/BackgroundGlow";
import { PoolCharts } from "./components/PoolCharts";
import { PageHeader, PairLogos, StatRow, StatTile } from "@/global/brutal";
import { Skeleton } from "@/components/ui/skeleton";


export default function PoolDetails() {
     const {poolId} = useParams();
    const {data:pool} = useGetSinglePool(poolId);

  if (!pool) {
    return (
      <main className="relative flex min-h-screen flex-col">
        <BackgroundGlow />
        <Navbar />
        <div className="mx-auto w-full max-w-7xl flex-1 space-y-3 px-4 py-10">
          <Skeleton className="h-14 w-1/3" />
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
          </div>
          <Skeleton className="h-64 w-full" />
        </div>
        <Footer />
      </main>
    )
  }

  return (
    <main className="relative flex min-h-screen flex-col">
      <BackgroundGlow />
      <Navbar />

      <div className="mx-auto w-full max-w-7xl flex-1 px-4 py-10">
        <PageHeader
          backTo="/explore"
          backLabel="Back to Explore"
          eyebrow="0.3% fee tier"
          title={
            <span className="flex items-center gap-4">
              <PairLogos a={pool.tokenA} b={pool.tokenB} size={48} />
              <span className="min-w-0 truncate">
                {pool.tokenA.symbol}
                <span className="text-muted-foreground">/</span>
                {pool.tokenB.symbol}
              </span>
            </span>
          }
          actions={
            <>
              <Link
                to={`/pool/add/${poolId}`}
                className="inline-flex h-11 items-center gap-2 border-2 border-primary bg-primary px-5 font-mono text-xs font-bold uppercase tracking-[0.12em] text-primary-foreground transition-[transform,box-shadow] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-hard-light"
              >
                <Plus className="h-4 w-4" />
                Add Liquidity
              </Link>
              {pool.apr && (
                <Link
                  to={`/pool/withdraw/${poolId}`}
                  className="inline-flex h-11 items-center gap-2 border-2 border-border px-5 font-mono text-xs font-bold uppercase tracking-[0.12em] text-foreground transition-colors hover:border-foreground"
                >
                  <Minus className="h-4 w-4" />
                  Remove Liquidity
                </Link>
              )}
            </>
          }
        />

        {/* Key stats */}
        <div className="mb-8 grid grid-cols-2 gap-3 md:grid-cols-4">
          <StatTile
            label="Total Value Locked"
            value={formatCurrency(pool.tvl)}
            sub={
              <span className="flex items-center gap-1 text-emerald-400">
                <TrendingUp className="h-3 w-3" />
                +12.5% (24h)
              </span>
            }
          />
          <StatTile
            label="24h Volume"
            value={formatCurrency(pool.volume24h)}
            sub={
              <span className="flex items-center gap-1 text-emerald-400">
                <TrendingUp className="h-3 w-3" />
                +8.2% (24h)
              </span>
            }
          />
          <StatTile
            label="24h Fees"
            value={formatCurrency(pool.fees24h)}
            sub={<>≈ {formatCurrency((pool.fees24h / pool.tvl) * 365 * 100)}% APR</>}
          />
          <StatTile
            label="Current APR"
            accent
            value={`${pool.apr.toFixed(2)}%`}
            sub="Based on 24h fees"
          />
        </div>

        {/* Reserves */}
        <section className="panel mb-8">
          <div className="border-b-2 border-border px-5 py-3">
            <h2 className="eyebrow">Reserves</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2">
            {(
              [
                [pool.tokenA, pool.reserves.formattedBalanceA],
                [pool.tokenB, pool.reserves.formattedBalanceB],
              ] as const
            ).map(([token, amount], i) => (
              <div
                key={token.mint.toString()}
                className={`flex items-center justify-between gap-4 p-5 ${i > 0 ? "border-t-2 border-border md:border-l-2 md:border-t-0" : ""}`}
              >
                <span className="font-bold text-foreground">{token.symbol}</span>
                <span className="num truncate text-2xl font-bold text-foreground">
                  {formatNumber(amount)}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Will figure this part out after integrating addliquidty function */}
        {/* My Position (if exists) */}
           {/* the apr should be the id i havnt found how to get the pool id 
                  thats why i used a random value not to get an error fix this later!! */}
        {/* {pool.apr && (
          <div className="glass rounded-2xl p-6 mb-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-foreground">Your Position</h2>
              <Button asChild variant="ghost" size="sm" className="text-primary">
                   the apr should be the id i havnt found how to get the pool id 
                  thats why i used a random value not to get an error fix this later!!
                <Link to={`/pool/withdraw?pool=${pool.apr}`}>Manage Position</Link>
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Your Liquidity</p>
                <p className="text-2xl font-bold text-foreground">{formatCurrency(pool.myLiquidity)}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">Pool Share</p>
                <p className="text-2xl font-bold text-foreground">{(pool.myShare! * 100).toFixed(4)}%</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">Unclaimed Fees</p>
                <p className="text-2xl font-bold text-emerald-400">{formatCurrency(pool.myLiquidity * 0.024)}</p>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-border/30">
              <p className="text-sm text-muted-foreground mb-2">Your Pooled Tokens</p>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <span className="text-xl">{pool.tokenA.logoURI}</span>
                  <span className="font-medium text-foreground">
                    {formatNumber((pool.myLiquidity / pool.token0.price) * 0.5)} {pool.token0.symbol}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xl">{pool.token1.icon}</span>
                  <span className="font-medium text-foreground">
                    {formatNumber((pool.myLiquidity / pool.token1.price) * 0.5)} {pool.token1.symbol}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )} */}

        {/* Pool Information */}
        <section className="panel mb-8">
          <div className="border-b-2 border-border px-5 py-3">
            <h2 className="eyebrow">Pool Information</h2>
          </div>
          <div className="grid grid-cols-1 gap-x-10 px-5 py-3 md:grid-cols-2">
            <StatRow label="Pool Address">
              <span className="inline-flex items-center gap-2">
                0x1234...5678
                <button className="text-primary hover:text-primary/80" aria-label="Open in explorer">
                  <ExternalLink className="h-4 w-4" />
                </button>
              </span>
            </StatRow>
            <StatRow label="Fee Tier">0.3%</StatRow>
            <StatRow label={`${pool.tokenA.symbol} Price`}>
              ${formatNumber(pool.reserves.balanceA)}
            </StatRow>
            <StatRow label={`${pool.tokenB.symbol} Price`}>
              ${formatNumber(pool.reserves.balanceB)}
            </StatRow>
            <StatRow label="Total Transactions">1,234,567</StatRow>
            <StatRow label="Created">365 days ago</StatRow>
          </div>
        </section>

        <PoolCharts />
      </div>

      <Footer />
    </main>
  )
}
