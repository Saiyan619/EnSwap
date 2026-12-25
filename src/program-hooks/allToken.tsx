import { PublicKey } from "@solana/web3.js";
import { useGetAllPools } from "./getPools";
import { useMemo } from "react";
import {
  applySlippage,
  BPS_DENOMINATOR,
  formatRaw,
  fromRaw,
  toRaw,
} from "./shared";

export function useAllTokens() {
  const { data: pools, isPending: isLoading } = useGetAllPools();

  const tokens = useMemo(() => {
    if (!pools) return [];
    return [
      ...new Map(
        pools.flatMap((pool) => [
          [pool.tokenA.mint.toString(), pool.tokenA],
          [pool.tokenB.mint.toString(), pool.tokenB],
        ])
      ).values(),
    ];
  }, [pools]);

  return { tokens, isLoading };
}

export function useFindDirectPool(
  fromMint: PublicKey | null,
  toMint: PublicKey | null
) {
  const { data: pools, isPending: isLoading } = useGetAllPools();

  const pool = useMemo(() => {
    if (!pools || !fromMint || !toMint) return undefined;

    const matches = pools.filter(
      (pool) =>
        (pool.mintA.equals(fromMint) && pool.mintB.equals(toMint)) ||
        (pool.mintA.equals(toMint) && pool.mintB.equals(fromMint))
    );

    // The contract allows both A/B and B/A pools for the same pair.
    // If both exist, route through the one with the most liquidity.
    return matches.sort((a, b) => {
      const depthA = a.reserves.rawA * a.reserves.rawB;
      const depthB = b.reserves.rawA * b.reserves.rawB;
      return depthA === depthB ? 0 : depthA > depthB ? -1 : 1;
    })[0];
  }, [pools, fromMint, toMint]);

  return {
    pool,
    isLoading,
    exists: !!pool,
  };
}

/**
 * Constant product output, in raw units, exactly as the swap instruction computes it:
 *   amount_in_post_fee = amount_in * (10000 - fee_bps) / 10000
 *   amount_out = reserve_out * amount_in_post_fee / (reserve_in + amount_in_post_fee)
 */
export const quoteSwapRaw = (
  amountIn: bigint,
  reserveIn: bigint,
  reserveOut: bigint,
  feeBps: bigint
): bigint => {
  if (amountIn <= 0n || reserveIn <= 0n || reserveOut <= 0n) return 0n;
  const amountInPostFee = (amountIn * (BPS_DENOMINATOR - feeBps)) / BPS_DENOMINATOR;
  const denominator = reserveIn + amountInPostFee;
  if (denominator === 0n) return 0n;
  return (reserveOut * amountInPostFee) / denominator;
};

export function useSwapQuote(
  fromMint: PublicKey | null,
  toMint: PublicKey | null,
  inputAmount: string,
  slippageTolerance: number = 0.5
) {
  const { pool, isLoading } = useFindDirectPool(fromMint, toMint);

  return useMemo(() => {
    const empty = {
      pool,
      outputAmount: 0,
      /** Exact output as a decimal string, valid for the output token's decimals. */
      outputText: "",
      priceImpact: 0,
      minimumReceived: 0,
      rawAmountIn: 0n,
      rawMinimumReceived: 0n,
      fee: 0,
      feeBps: pool?.account.feeBps ?? 0,
      spotPrice: 0,
      isValid: false,
      error: null as string | null,
      isLoading,
    };

    if (!pool || !fromMint || !toMint || !inputAmount) return empty;

    const isDirect = pool.mintA.equals(fromMint);
    const tokenIn = isDirect ? pool.tokenA : pool.tokenB;
    const tokenOut = isDirect ? pool.tokenB : pool.tokenA;
    const reserveIn = isDirect ? pool.reserves.rawA : pool.reserves.rawB;
    const reserveOut = isDirect ? pool.reserves.rawB : pool.reserves.rawA;

    const rawAmountIn = toRaw(inputAmount, tokenIn.decimals);
    if (rawAmountIn === null) {
      return {
        ...empty,
        error: `Enter a valid amount (max ${tokenIn.decimals} decimals)`,
      };
    }
    if (rawAmountIn === 0n) return empty;
    if (reserveIn === 0n || reserveOut === 0n) {
      return { ...empty, error: "This pool has no liquidity yet" };
    }

    const feeBps = BigInt(pool.account.feeBps);
    const rawOut = quoteSwapRaw(rawAmountIn, reserveIn, reserveOut, feeBps);
    if (rawOut === 0n) {
      return { ...empty, rawAmountIn, error: "Amount too small to swap" };
    }
    const rawMinimumReceived = applySlippage(rawOut, slippageTolerance);

    const amountIn = fromRaw(rawAmountIn, tokenIn.decimals);
    const outputAmount = fromRaw(rawOut, tokenOut.decimals);
    const reserveInDisplay = fromRaw(reserveIn, tokenIn.decimals);
    const reserveOutDisplay = fromRaw(reserveOut, tokenOut.decimals);

    const spotPriceBefore = reserveOutDisplay / reserveInDisplay;
    const spotPriceAfter =
      (reserveOutDisplay - outputAmount) / (reserveInDisplay + amountIn);
    const priceImpact =
      Math.abs((spotPriceAfter - spotPriceBefore) / spotPriceBefore) * 100;

    return {
      ...empty,
      outputAmount,
      outputText: formatRaw(rawOut, tokenOut.decimals),
      priceImpact,
      minimumReceived: fromRaw(rawMinimumReceived, tokenOut.decimals),
      rawAmountIn,
      rawMinimumReceived,
      fee: fromRaw(
        (rawAmountIn * feeBps) / BPS_DENOMINATOR,
        tokenIn.decimals
      ),
      feeBps: pool.account.feeBps,
      spotPrice: spotPriceBefore,
      isValid: true,
      isLoading: false,
    };
  }, [pool, fromMint, toMint, inputAmount, slippageTolerance, isLoading]);
}
