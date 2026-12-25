import { useState, useEffect } from "react";
import { AlertTriangle } from "lucide-react";
import { useParams } from "react-router-dom";
import BackgroundGlow from "@/global/BackgroundGlow";
import Navbar from "@/global/Navbar";
import Footer from "@/global/Footer";
import { InfoHint, Notice, PageHeader, PairLogos, StatRow, TokenLogo } from "@/global/brutal";
import { cn } from "@/lib/utils";
import { useGetSinglePool } from "@/program-hooks/getPools";
import { useWithdrawLiquidity } from "@/program-hooks/withdrawLiquidity";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import {
  getAccount,
  getAssociatedTokenAddressSync,
  getMint,
  TOKEN_PROGRAM_ID,
} from "@solana/spl-token";

export default function WithdrawLiquidityPage() {
  const { poolId } = useParams();
  const { data: pool } = useGetSinglePool(poolId);
  const { withdrawNewLiquidity, isPending } = useWithdrawLiquidity();
  const { connection } = useConnection();
  const { publicKey } = useWallet();

  const [lpTokenAmount, setLpTokenAmount] = useState("");
  const [slippage, setSlippage] = useState(0.5);
  const [userLpBalance, setUserLpBalance] = useState(0);
  const [estimatedAmountA, setEstimatedAmountA] = useState(0);
  const [estimatedAmountB, setEstimatedAmountB] = useState(0);
  const [totalLpSupply, setTotalLpSupply] = useState(0);
  // Fetch user's LP token balance
  useEffect(() => {
    const fetchLpBalance = async () => {
      if (!pool || !publicKey) return;
      try {
        const lpMintInfo = await getMint(connection, pool.lpMint);
        const totalSupply =
          Number(lpMintInfo.supply) / Math.pow(10, lpMintInfo.decimals);
        // Get user's LP token account (contains user's balance)
        const userLpTokenAccount = await getAssociatedTokenAddressSync(
          pool.lpMint,
          publicKey,
          false,
          TOKEN_PROGRAM_ID
        );

        const userLpAccount = await getAccount(connection, userLpTokenAccount);
        const balance =
          Number(userLpAccount.amount) / Math.pow(10, lpMintInfo.decimals);

        setUserLpBalance(balance);
        setTotalLpSupply(totalSupply);
      } catch (error) {
        console.log("No LP tokens found");
        setUserLpBalance(0);
      }
    };
    fetchLpBalance();
  }, [pool, publicKey, connection]);

  // Calculate estimated withdrawals
  useEffect(() => {
    if (!pool || !lpTokenAmount || isNaN(parseFloat(lpTokenAmount))) {
      setEstimatedAmountA(0);
      setEstimatedAmountB(0);
      return;
    }

    const lpAmount = parseFloat(lpTokenAmount);
    // Calculate proportional share
    // const shareOfPool = lpAmount / Number(totalLpSupply)
    // Estimated amounts user will receive
    const estimatedA =
      (lpAmount * pool.reserves.formattedBalanceA) / totalLpSupply;
    const estimatedB =
      (lpAmount * pool.reserves.formattedBalanceB) / totalLpSupply;
    setEstimatedAmountA(estimatedA);
    setEstimatedAmountB(estimatedB);
  }, [lpTokenAmount, pool]);

  const handleWithdraw = () => {
    if (!pool || !lpTokenAmount) return;

    const lpAmount = parseFloat(lpTokenAmount);

    // Calculate minimum amounts with slippage protection
    const minAmountA = estimatedAmountA * (1 - slippage / 100);
    const minAmountB = estimatedAmountB * (1 - slippage / 100);

    const data = {
      lp_tokens: lpAmount,
      min_amount_a: minAmountA,
      min_amount_b: minAmountB,
      mint_a: pool.mintA,
      mint_b: pool.mintB,
    };

    console.log("Withdraw data:", data);
    withdrawNewLiquidity(data);
  };

  const setPercentage = (percent: number) => {
    const amount = (userLpBalance * percent) / 100;
    setLpTokenAmount(amount.toString());
  };

  if (!pool) {
    return (
      <main className="relative flex min-h-screen flex-col">
        <BackgroundGlow />
        <Navbar />
        <div className="mx-auto w-full max-w-xl flex-1 px-4 py-10">
          <Notice title="Pool not found" tone="error">
            Check the link, or open the pool from your positions.
          </Notice>
        </div>
        <Footer />
      </main>
    );
  }

  const withdrawPercentage =
    userLpBalance > 0
      ? (parseFloat(lpTokenAmount || "0") / userLpBalance) * 100
      : 0;

  const hasAmount = !!lpTokenAmount && parseFloat(lpTokenAmount) > 0;

  return (
    <main className="relative flex min-h-screen flex-col">
      <BackgroundGlow />
      <Navbar />

      <div className="mx-auto w-full max-w-xl flex-1 px-4 py-10">
        <PageHeader
          backTo="/pool"
          backLabel="Pools"
          eyebrow={`${pool.tokenA.symbol}/${pool.tokenB.symbol} · 0.3% fee tier`}
          title="Remove liquidity"
        />

        {/* Your Position Summary */}
        <div className="panel mb-6 flex items-center justify-between gap-4 p-5">
          <div className="flex items-center gap-3">
            <PairLogos a={pool.tokenA} b={pool.tokenB} size={36} />
            <div>
              <p className="eyebrow">Your LP tokens</p>
              <p className="text-sm font-bold text-foreground">
                {pool.tokenA.symbol}/{pool.tokenB.symbol}
              </p>
            </div>
          </div>
          <p className="num truncate text-2xl font-bold text-primary sm:text-3xl">
            {userLpBalance.toFixed(6)}
          </p>
        </div>

        {/* Main Card */}
        <div className="panel-accent">
          {/* LP Token Input */}
          <section className="border-b-2 border-border p-5">
            <p className="eyebrow mb-4 flex items-center gap-1.5">
              LP tokens to burn
              <InfoHint text="Burning LP tokens returns your share of both reserves to your wallet." />
            </p>
            <div className="well p-4 transition-colors focus-within:border-primary">
              <div className="mb-3 flex items-center justify-between">
                <span className="eyebrow">Amount</span>
                <span className="num text-[11px] text-muted-foreground">
                  Balance: <span className="text-foreground">{userLpBalance.toFixed(6)}</span>
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="0"
                  value={lpTokenAmount}
                  onChange={(e) => setLpTokenAmount(e.target.value)}
                  aria-label="LP tokens to burn"
                  className="num w-0 flex-1 bg-transparent text-3xl font-semibold text-foreground placeholder:text-muted-foreground/40 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setLpTokenAmount(userLpBalance.toString())}
                  className="border-2 border-primary px-3 py-1.5 font-mono text-xs font-bold uppercase tracking-[0.12em] text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
                >
                  Max
                </button>
              </div>

              {/* Quick percentage buttons */}
              <div className="mt-4 grid grid-cols-4 gap-2">
                {[25, 50, 75, 100].map((percent) => (
                  <button
                    key={percent}
                    type="button"
                    onClick={() => setPercentage(percent)}
                    className={cn(
                      "chip",
                      Math.abs(withdrawPercentage - percent) < 1 && "chip-active"
                    )}
                  >
                    {percent}%
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Slippage Settings */}
          <section className="border-b-2 border-border p-5">
            <p className="eyebrow mb-4 flex items-center gap-1.5">
              Slippage protection
              <InfoHint text="If you'd receive less than the minimums below when the transaction runs, it reverts." />
            </p>
            <div className="grid grid-cols-4 gap-2">
              {[0.1, 0.5, 1.0, 3.0].map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setSlippage(value)}
                  className={cn("chip", slippage === value && "chip-active")}
                >
                  {value}%
                </button>
              ))}
            </div>
          </section>

          <section className="space-y-4 p-5">
            {/* You Will Receive */}
            {hasAmount && (
              <>
                <div>
                  <p className="eyebrow mb-3">You will receive · estimated</p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {(
                      [
                        [pool.tokenA, estimatedAmountA, Number(estimatedAmountA.toFixed(6))],
                        [pool.tokenB, estimatedAmountB, estimatedAmountB.toFixed(6)],
                      ] as const
                    ).map(([token, estimate, shown]) => (
                      <div key={token.mint.toString()} className="well p-4">
                        <div className="mb-3 flex items-center gap-2">
                          <TokenLogo src={token.logoURI} symbol={token.symbol} size={24} />
                          <span className="truncate font-bold text-foreground">
                            {token.symbol}
                          </span>
                        </div>
                        <p className="num truncate text-2xl font-bold text-foreground">
                          {shown}
                        </p>
                        <p className="num mt-1 text-[11px] text-muted-foreground">
                          Min: {(estimate * (1 - slippage / 100)).toFixed(6)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Transaction Summary */}
                <div className="border-2 border-border px-4 py-2">
                  <StatRow label="LP tokens to burn">
                    <span className="font-bold">{parseFloat(lpTokenAmount).toFixed(6)}</span>
                  </StatRow>
                  <StatRow label="Share of position">
                    {withdrawPercentage.toFixed(2)}%
                  </StatRow>
                  <StatRow label="Slippage tolerance">{slippage}%</StatRow>
                </div>
              </>
            )}

            {/* Warning for 100% withdrawal */}
            {withdrawPercentage >= 99 && lpTokenAmount && (
              <div className="flex items-start gap-3 border-2 border-primary bg-primary/10 p-4">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                <div>
                  <p className="text-sm font-bold text-foreground">
                    Removing all liquidity
                  </p>
                  <p className="text-sm text-muted-foreground">
                    You will close this position entirely and stop earning fees.
                  </p>
                </div>
              </div>
            )}

            {/* Withdraw Button */}
            <button
              type="button"
              onClick={handleWithdraw}
              disabled={
                !lpTokenAmount || parseFloat(lpTokenAmount) <= 0 || isPending
              }
              className="btn-cta"
            >
              {isPending
                ? "Withdrawing..."
                : !lpTokenAmount || parseFloat(lpTokenAmount) <= 0
                  ? "Enter LP token amount"
                  : `Remove Liquidity`}
            </button>
          </section>
        </div>
      </div>

      <Footer />
    </main>
  );
}
