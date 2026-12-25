import { useQuery } from "@tanstack/react-query";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { PublicKey } from "@solana/web3.js";
import {
  getAccount,
  getAssociatedTokenAddressSync,
  getMint,
  TOKEN_PROGRAM_ID,
} from "@solana/spl-token";
import { describeToken, getReadOnlyProgram, getTokenMap } from "./shared";

export interface UserPosition {
  poolId: string;
  poolAddress: PublicKey;
  lpMint: PublicKey;
  tokenA: {
    mint: PublicKey;
    symbol: string;
    name: string;
    decimals: number;
    logoURI: string;
  };
  tokenB: {
    mint: PublicKey;
    symbol: string;
    name: string;
    decimals: number;
    logoURI: string;
  };
  lpTokenBalance: number;
  lpTokenBalanceRaw: bigint;
  shareOfPool: number; // Percentage (0-100)
  totalLpSupply: number;
  feeTier: number; // Fee in basis points
}

export const useUserPositions = () => {
  const { connection } = useConnection();
  const { publicKey } = useWallet();

  const fetchUserPositions = async (): Promise<UserPosition[]> => {
    if (!publicKey) return [];

    const program = getReadOnlyProgram(connection);
    const [allPools, tokenMap] = await Promise.all([
      program.account.pool.all(),
      getTokenMap(),
    ]);

    const userPositions: UserPosition[] = [];

    for (const poolData of allPools) {
      const pool = poolData.account;

      try {
        const lpMintInfo = await getMint(connection, pool.lpMint);
        const lpDecimals = lpMintInfo.decimals;
        const totalLpSupply =
          Number(lpMintInfo.supply) / Math.pow(10, lpDecimals);

        const userLpTokenAccount = getAssociatedTokenAddressSync(
          pool.lpMint,
          publicKey,
          false,
          TOKEN_PROGRAM_ID
        );

        // Throws if the user has never held this pool's LP token (no position).
        const lpTokenAccount = await getAccount(connection, userLpTokenAccount);
        const lpBalanceRaw = lpTokenAccount.amount;
        if (lpBalanceRaw === 0n) continue;
        const lpBalance = Number(lpBalanceRaw) / Math.pow(10, lpDecimals);

        const [mintAInfo, mintBInfo] = await Promise.all([
          getMint(connection, pool.mintA),
          getMint(connection, pool.mintB),
        ]);

        const metaA = describeToken(pool.mintA, tokenMap.get(pool.mintA.toString()));
        const metaB = describeToken(pool.mintB, tokenMap.get(pool.mintB.toString()));

        userPositions.push({
          poolId: poolData.publicKey.toString(),
          poolAddress: poolData.publicKey,
          lpMint: pool.lpMint,
          tokenA: {
            mint: pool.mintA,
            decimals: mintAInfo.decimals,
            ...metaA,
            logoURI: metaA.logoURI || "",
          },
          tokenB: {
            mint: pool.mintB,
            decimals: mintBInfo.decimals,
            ...metaB,
            logoURI: metaB.logoURI || "",
          },
          lpTokenBalance: lpBalance,
          lpTokenBalanceRaw: lpBalanceRaw,
          shareOfPool: (lpBalance / totalLpSupply) * 100,
          totalLpSupply,
          feeTier: pool.feeBps,
        });
      } catch {
        // No LP token account for this pool: the user has no position here.
        continue;
      }
    }

    return userPositions;
  };

  return useQuery({
    queryKey: ["userPositions", publicKey?.toString()],
    queryFn: fetchUserPositions,
    enabled: !!publicKey,
    staleTime: 30000,
    refetchOnWindowFocus: true,
  });
};

// Hook to get a single position by pool ID
export const useUserPosition = (poolId: string | undefined) => {
  const { data: positions, ...rest } = useUserPositions();

  const position = positions?.find((pos) => pos.poolId === poolId);

  return {
    data: position,
    ...rest,
  };
};
