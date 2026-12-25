import idl from "@/idl/enswap.json";
import { EnswapAmm } from "@/idlTypes/enswapType";
import { Program } from "@coral-xyz/anchor";
import { TokenListProvider, TokenInfo } from "@solana/spl-token-registry";
import { Connection, PublicKey } from "@solana/web3.js";

// LP mint is created with `mint::decimals = 6` in initialize_pool.
export const LP_DECIMALS = 6;
// add_liquidity burns this many LP units from the first depositor.
export const MINIMUM_LIQUIDITY = 1000n;
export const BPS_DENOMINATOR = 10000n;

/**
 * Program instance for reads only (fetching pool accounts).
 * Needs no wallet, so pages can load before the user connects.
 */
export const getReadOnlyProgram = (connection: Connection) =>
  new Program<EnswapAmm>(idl as EnswapAmm, { connection });

// The token list is large and never changes while the app is open: fetch it once.
let tokenMapPromise: Promise<Map<string, TokenInfo>> | null = null;
export const getTokenMap = (): Promise<Map<string, TokenInfo>> => {
  if (!tokenMapPromise) {
    tokenMapPromise = new TokenListProvider()
      .resolve()
      .then((list) => {
        const map = new Map<string, TokenInfo>();
        for (const item of list.filterByClusterSlug("devnet").getList()) {
          map.set(item.address, item);
        }
        return map;
      })
      .catch((error) => {
        // Missing names/logos should never stop pools from loading.
        console.error("Could not load token list:", error);
        tokenMapPromise = null;
        return new Map<string, TokenInfo>();
      });
  }
  return tokenMapPromise;
};

export const shortenAddress = (address: PublicKey | string, chars = 4) => {
  const str = address.toString();
  return `${str.slice(0, chars)}…${str.slice(-chars)}`;
};

/** Symbol/name for a mint, falling back to its shortened address when it isn't in the token list. */
export const describeToken = (mint: PublicKey, info?: TokenInfo) => ({
  symbol: info?.symbol || shortenAddress(mint),
  name: info?.name || `Token ${shortenAddress(mint, 6)}`,
  logoURI: info?.logoURI,
});

/**
 * Exact conversion of a user-typed decimal string to raw token units.
 * Returns null for anything that isn't a valid non-negative amount, or that
 * has more decimal places than the token supports.
 */
export const toRaw = (amount: string, decimals: number): bigint | null => {
  const value = amount.trim();
  if (!/^\d*\.?\d*$/.test(value) || value === "" || value === ".") return null;
  const [whole = "", fraction = ""] = value.split(".");
  if (fraction.length > decimals) return null;
  return BigInt((whole || "0") + fraction.padEnd(decimals, "0"));
};

/** Raw token units to a display number. */
export const fromRaw = (raw: bigint, decimals: number): number =>
  Number(raw) / 10 ** decimals;

/** Raw token units to an exact decimal string (no float rounding), trailing zeros trimmed. */
export const formatRaw = (raw: bigint, decimals: number): string => {
  const str = raw.toString().padStart(decimals + 1, "0");
  const whole = str.slice(0, str.length - decimals);
  const fraction = str.slice(str.length - decimals).replace(/0+$/, "");
  return fraction ? `${whole}.${fraction}` : whole;
};

/** Integer square root (floor), matching Rust's u128::isqrt. */
export const isqrt = (value: bigint): bigint => {
  if (value < 0n) throw new Error("isqrt of negative number");
  if (value < 2n) return value;
  let x = value;
  let y = (x + 1n) / 2n;
  while (y < x) {
    x = y;
    y = (x + value / x) / 2n;
  }
  return x;
};

/** Slippage percent (e.g. 0.5) to basis points (50). */
export const slippageToBps = (slippagePercent: number) =>
  BigInt(Math.round(slippagePercent * 100));

/** Apply a slippage tolerance to a raw amount, rounding down. */
export const applySlippage = (raw: bigint, slippagePercent: number) =>
  (raw * (BPS_DENOMINATOR - slippageToBps(slippagePercent))) / BPS_DENOMINATOR;

export const explorerTxUrl = (signature: string) =>
  `https://explorer.solana.com/tx/${signature}?cluster=devnet`;

/** Sort two mints by their bytes, so a pair always maps to the same order. */
export const sortMints = (a: PublicKey, b: PublicKey): [PublicKey, PublicKey] =>
  a.toBuffer().compare(b.toBuffer()) <= 0 ? [a, b] : [b, a];
