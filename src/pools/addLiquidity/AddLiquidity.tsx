import { useMemo, useState } from "react";
import { AlertCircle, TrendingUp } from "lucide-react";
import BackgroundGlow from "@/global/BackgroundGlow";
import Navbar from "@/global/Navbar";
import Footer from "@/global/Footer";
import { useParams } from "react-router-dom";
import { InfoHint, Notice, PageHeader, PairLogos, StatRow, StatTile, TokenLogo } from "@/global/brutal";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useWallet } from "@solana/wallet-adapter-react";
import { useWalletModal } from "@solana/wallet-adapter-react-ui";
import { useAddLiquidity } from "@/program-hooks/addLiquidity";
import { EnrichedPool, useGetSinglePool } from "@/program-hooks/getPools";
import { TokenBalance, useTokenBalances } from "@/program-hooks/tokenBalances";
import {
  applySlippage,
  formatRaw,
  isqrt,
  LP_DECIMALS,
  MINIMUM_LIQUIDITY,
  toRaw,
} from "@/program-hooks/shared";

const slippageOptions = [
  { id: "low", title: "Low", desc: "0.1% slippage", percent: "0.1" },
  { id: "medium", title: "Medium", desc: "0.5% slippage", percent: "0.5" },
  { id: "high", title: "High", desc: "1.0% slippage", percent: "1.0" },
];

const ceilDiv = (a: bigint, b: bigint) => (a + b - 1n) / b;

type DepositQuote =
  | { ok: false; error: string | null }
  | {
      ok: true;
      rawA: bigint;
      rawB: bigint;
      /** Amounts the program will actually transfer. */
      actualA: bigint;
      actualB: bigint;
      /** LP the user ends up with. */
      lpReceived: bigint;
      /** Sent as min_lp_tokens (ignored by the program on the first deposit). */
      minLp: bigint;
      shareAfter: number;
    };

/**
 * Mirrors the add_liquidity instruction exactly, in raw units.
 * - First deposit (both reserves 0): mints isqrt(a*b), requires > 1000,
 *   then burns 1000 from the depositor. Transfers the full amounts.
 * - Later deposits: lp = min(a*S/rA, b*S/rB); transfers lp*rA/S and lp*rB/S.
 */
const quoteDeposit = (
  pool: EnrichedPool,
  amount0: string,
  amount1: string,
  slippagePercent: number,
  balances: Map<string, TokenBalance> | undefined
): DepositQuote => {
  if (!amount0 || !amount1) return { ok: false, error: null };

  const rawA = toRaw(amount0, pool.tokenA.decimals);
  const rawB = toRaw(amount1, pool.tokenB.decimals);
  if (rawA === null) {
    return { ok: false, error: `Invalid ${pool.tokenA.symbol} amount (max ${pool.tokenA.decimals} decimals)` };
  }
  if (rawB === null) {
    return { ok: false, error: `Invalid ${pool.tokenB.symbol} amount (max ${pool.tokenB.decimals} decimals)` };
  }
  if (rawA === 0n || rawB === 0n) return { ok: false, error: null };

  // The program checks the wallet holds the full max amounts (not just what it transfers),
  // and needs both token accounts to exist already.
  if (balances) {
    const checks: [EnrichedPool["tokenA"], bigint][] = [
      [pool.tokenA, rawA],
      [pool.tokenB, rawB],
    ];
    for (const [token, raw] of checks) {
      const balance = balances.get(token.mint.toString());
      if (!balance?.exists) {
        return { ok: false, error: `You have no ${token.symbol} token account` };
      }
      if (balance.amount < raw) {
        return { ok: false, error: `Insufficient ${token.symbol} balance` };
      }
    }
  }

  const { rawA: reserveA, rawB: reserveB } = pool.reserves;

  if (reserveA === 0n && reserveB === 0n) {
    const minted = isqrt(rawA * rawB);
    if (minted <= MINIMUM_LIQUIDITY) {
      return {
        ok: false,
        error: "First deposit too small: increase both amounts",
      };
    }
    return {
      ok: true,
      rawA,
      rawB,
      actualA: rawA,
      actualB: rawB,
      lpReceived: minted - MINIMUM_LIQUIDITY,
      minLp: 0n,
      shareAfter: 100,
    };
  }

  const supply = pool.lpSupply;
  if (reserveA === 0n || reserveB === 0n || supply === 0n) {
    return { ok: false, error: "This pool can't accept deposits right now" };
  }

  const lpFromA = (rawA * supply) / reserveA;
  const lpFromB = (rawB * supply) / reserveB;
  const lp = lpFromA < lpFromB ? lpFromA : lpFromB;
  const actualA = (lp * reserveA) / supply;
  const actualB = (lp * reserveB) / supply;
  if (lp === 0n || actualA === 0n || actualB === 0n) {
    return { ok: false, error: "Amount too small" };
  }

  return {
    ok: true,
    rawA,
    rawB,
    actualA,
    actualB,
    lpReceived: lp,
    minLp: applySlippage(lp, slippagePercent),
    shareAfter: (Number(lp) / Number(supply + lp)) * 100,
  };
};

export default function AddLiquidityPage() {
  const { poolId } = useParams();
  const { data: pool, isPending: poolLoading } = useGetSinglePool(poolId);
  const { data: balances } = useTokenBalances([pool?.mintA, pool?.mintB]);
  const { addNewLiquidity, isPending } = useAddLiquidity();
  const { connected } = useWallet();
  const { setVisible: openWalletModal } = useWalletModal();

  const [amount0, setAmount0] = useState("");
  const [amount1, setAmount1] = useState("");
  const [selected, setSelected] = useState("0.5");

  const isEmptyPool =
    !!pool && pool.reserves.rawA === 0n && pool.reserves.rawB === 0n;

  // For an existing pool, keep the amounts at the pool ratio.
  // For an empty pool both are free: the first deposit sets the price.
  const syncOther = (
    value: string,
    fromDecimals: number,
    toDecimals: number,
    fromReserve: bigint,
    toReserve: bigint,
    setOther: (v: string) => void
  ) => {
    if (!pool || isEmptyPool || fromReserve === 0n || toReserve === 0n) return;
    if (value === "") return setOther("");
    const raw = toRaw(value, fromDecimals);
    if (raw === null) return;
    setOther(formatRaw(ceilDiv(raw * toReserve, fromReserve), toDecimals));
  };

  const handleAmount0Change = (value: string) => {
    setAmount0(value);
    if (pool) {
      syncOther(value, pool.tokenA.decimals, pool.tokenB.decimals,
        pool.reserves.rawA, pool.reserves.rawB, setAmount1);
    }
  };

  const handleAmount1Change = (value: string) => {
    setAmount1(value);
    if (pool) {
      syncOther(value, pool.tokenB.decimals, pool.tokenA.decimals,
        pool.reserves.rawB, pool.reserves.rawA, setAmount0);
    }
  };

  const quote = useMemo<DepositQuote>(
    () =>
      pool
        ? quoteDeposit(pool, amount0, amount1, Number(selected), connected ? balances : undefined)
        : { ok: false, error: null },
    [pool, amount0, amount1, selected, balances, connected]
  );

  if (!pool) {
    return (
      <main className="relative flex min-h-screen flex-col">
        <BackgroundGlow />
        <Navbar />
        <div className="mx-auto w-full max-w-xl flex-1 px-4 py-10">
          {poolLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-12 w-2/3" />
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-72 w-full" />
            </div>
          ) : (
            <Notice title="Pool not found" tone="error">
              Check the link, or pick a pool from the Explore page.
            </Notice>
          )}
        </div>
        <Footer />
      </main>
    );
  }

  const handleAddLiquidity = () => {
    if (!quote.ok) return;
    addNewLiquidity({
      rawMaxAmountA: quote.rawA,
      rawMaxAmountB: quote.rawB,
      rawMinLpTokens: quote.minLp,
      mintA: pool.mintA,
      mintB: pool.mintB,
    });
  };

  const walletBalance = (token: EnrichedPool["tokenA"]) => {
    if (!connected) return "-";
    const balance = balances?.get(token.mint.toString());
    if (!balance) return "…";
    return formatRaw(balance.amount, token.decimals);
  };

  const initialPrice =
    isEmptyPool && quote.ok
      ? Number(formatRaw(quote.rawB, pool.tokenB.decimals)) /
        Number(formatRaw(quote.rawA, pool.tokenA.decimals))
      : null;

  return (
    <main className="relative flex min-h-screen flex-col">
      <BackgroundGlow />
      <Navbar />

      <div className="mx-auto w-full max-w-xl flex-1 px-4 py-10">
        <PageHeader
          backTo="/pool"
          backLabel="Pools"
          eyebrow={`${pool.tokenA.symbol}/${pool.tokenB.symbol} · ${pool.account.feeBps / 100}% fee tier`}
          title="Add liquidity"
        />

        {/* Pool info */}
        <div className="mb-3 flex items-center gap-3">
          <PairLogos a={pool.tokenA} b={pool.tokenB} size={36} />
          <span className="text-lg font-bold text-foreground">
            {pool.tokenA.symbol}
            <span className="text-muted-foreground">/</span>
            {pool.tokenB.symbol}
          </span>
        </div>
        <div className="mb-6 grid grid-cols-2 gap-3">
          <StatTile label="Pool TVL" value={Number(pool.tvl)} />
          <StatTile
            label="APR"
            accent
            value={`${pool.apr.toFixed(1)}%`}
            sub={
              <span className="flex items-center gap-1 text-emerald-400">
                <TrendingUp className="h-3.5 w-3.5" /> Estimated
              </span>
            }
          />
        </div>

        {isEmptyPool && (
          <div className="mb-6 flex items-start gap-3 border-2 border-primary bg-primary/10 p-4">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
            <div>
              <p className="mb-1 font-bold text-foreground">
                You're the first liquidity provider
              </p>
              <p className="text-sm text-muted-foreground">
                The ratio of the two amounts you deposit sets the pool's
                starting price. 0.001 LP is permanently locked on the first
                deposit.
              </p>
            </div>
          </div>
        )}

        {/* Main card */}
        <div className="panel-accent">
          {/* Deposit amounts */}
          <section className="border-b-2 border-border p-5">
            <p className="eyebrow mb-4 flex items-center gap-1.5">
              Deposit amounts
              {!isEmptyPool && (
                <InfoHint text="Typing one amount fills in the other at the pool's current ratio." />
              )}
            </p>

            <div className="space-y-2">
              {(
                [
                  [pool.tokenA, amount0, handleAmount0Change],
                  [pool.tokenB, amount1, handleAmount1Change],
                ] as const
              ).map(([token, amount, onChange]) => (
                <div
                  key={token.mint.toString()}
                  className="well p-4 transition-colors focus-within:border-primary"
                >
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <span className="eyebrow">{token.symbol}</span>
                    <span className="num text-[11px] text-muted-foreground">
                      Balance: <span className="text-foreground">{walletBalance(token)}</span>
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <input
                      type="text"
                      inputMode="decimal"
                      placeholder="0"
                      value={amount}
                      onChange={(e) => onChange(e.target.value)}
                      aria-label={`${token.symbol} amount`}
                      className="num w-0 flex-1 bg-transparent text-3xl font-semibold text-foreground placeholder:text-muted-foreground/40 focus:outline-none"
                    />
                    <div className="flex shrink-0 items-center gap-2 border-2 border-border bg-card py-1.5 pl-1.5 pr-3">
                      <TokenLogo src={token.logoURI} symbol={token.symbol} size={28} />
                      <span className="max-w-[7rem] truncate font-bold text-foreground">
                        {token.symbol}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Slippage: only matters when the pool already has liquidity */}
          {!isEmptyPool && (
            <section className="border-b-2 border-border p-5">
              <p className="eyebrow mb-4 flex items-center gap-1.5">
                Slippage protection
                <InfoHint text="If the pool moves before your deposit confirms and you'd get fewer LP tokens than this allows, the transaction reverts." />
              </p>
              <div className="grid grid-cols-3 gap-2">
                {slippageOptions.map((opt) => {
                  const active = selected === opt.percent;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSelected(opt.percent)}
                      className={cn(
                        "border-2 p-3 text-left transition-colors",
                        active
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-background hover:border-foreground"
                      )}
                    >
                      <span className="block font-bold">{opt.title}</span>
                      <span
                        className={cn(
                          "num mt-1 block text-[11px]",
                          active ? "text-primary-foreground/80" : "text-muted-foreground"
                        )}
                      >
                        {opt.desc}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Summary + action */}
          <section className="space-y-4 p-5">
            {quote.ok && (
              <div className="border-2 border-border px-4 py-2">
                {initialPrice !== null && (
                  <StatRow label="Starting price">
                    1 {pool.tokenA.symbol} = {initialPrice.toPrecision(6)}{" "}
                    {pool.tokenB.symbol}
                  </StatRow>
                )}
                {!isEmptyPool && (
                  <StatRow
                    label="Will deposit"
                    hint="The program only takes what matches the pool ratio, so this can be slightly less than you typed."
                  >
                    {formatRaw(quote.actualA, pool.tokenA.decimals)} {pool.tokenA.symbol}
                    {" + "}
                    {formatRaw(quote.actualB, pool.tokenB.decimals)} {pool.tokenB.symbol}
                  </StatRow>
                )}
                <StatRow label="LP tokens received">
                  <span className="font-bold text-primary">
                    {formatRaw(quote.lpReceived, LP_DECIMALS)}
                  </span>
                </StatRow>
                {!isEmptyPool && (
                  <StatRow label={`Minimum LP · ${selected}%`}>
                    {formatRaw(quote.minLp, LP_DECIMALS)}
                  </StatRow>
                )}
                <StatRow label="Share of pool">
                  {quote.shareAfter < 0.01 ? "<0.01" : quote.shareAfter.toFixed(2)}%
                </StatRow>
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
            ) : (
              <button
                type="button"
                onClick={handleAddLiquidity}
                disabled={!quote.ok || isPending}
                className="btn-cta"
              >
                {isPending
                  ? "Adding Liquidity..."
                  : !quote.ok
                    ? quote.error ?? "Enter an amount"
                    : "Add Liquidity"}
              </button>
            )}
          </section>
        </div>
      </div>

      <Footer />
    </main>
  );
}
