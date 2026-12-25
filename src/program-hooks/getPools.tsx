import { useConnection } from "@solana/wallet-adapter-react";
import { TokenInfo } from "@solana/spl-token-registry";
import { useQuery } from "@tanstack/react-query";
import { getAccount, getMint } from "@solana/spl-token";
import { Connection, PublicKey } from "@solana/web3.js";
import { describeToken, getReadOnlyProgram, getTokenMap } from "./shared";

type PoolAccount = Awaited<
  ReturnType<ReturnType<typeof getReadOnlyProgram>["account"]["pool"]["fetch"]>
>;

/**
 * Adds token metadata, reserve balances and LP supply to a raw pool account.
 * Throws if any of it can't be fetched: a reserve that failed to load must
 * never be mistaken for an empty pool.
 */
const enrichPool = async (
  connection: Connection,
  tokenMap: Map<string, TokenInfo>,
  publicKey: PublicKey,
  account: PoolAccount
) => {
  const { mintA, mintB } = account;

  const [mintAData, mintBData, lpMintData, reserveA, reserveB] =
    await Promise.all([
      getMint(connection, mintA),
      getMint(connection, mintB),
      getMint(connection, account.lpMint),
      getAccount(connection, account.tokenReserveA),
      getAccount(connection, account.tokenReserveB),
    ]);

  const rawA = reserveA.amount;
  const rawB = reserveB.amount;
  const formattedBalanceA = Number(rawA) / 10 ** mintAData.decimals;
  const formattedBalanceB = Number(rawB) / 10 ** mintBData.decimals;

  return {
    // Account fields are kept both nested and at the top level, as pages use both.
    ...account,
    publicKey,
    account,
    tokenA: {
      mint: mintA,
      decimals: mintAData.decimals,
      supply: mintAData.supply.toString(),
      ...describeToken(mintA, tokenMap.get(mintA.toString())),
    },
    tokenB: {
      mint: mintB,
      decimals: mintBData.decimals,
      supply: mintBData.supply.toString(),
      ...describeToken(mintB, tokenMap.get(mintB.toString())),
    },
    reserves: {
      rawA,
      rawB,
      balanceA: Number(rawA),
      balanceB: Number(rawB),
      formattedBalanceA,
      formattedBalanceB,
      reserveAAddress: account.tokenReserveA.toString(),
      reserveBAddress: account.tokenReserveB.toString(),
    },
    lpSupply: lpMintData.supply,
    // Mock values: devnet tokens have no price feed (TVL just adds both amounts).
    tvl: formattedBalanceA + formattedBalanceB,
    volume24h: Math.random() * 50000000,
    fees24h: Math.random() * 50000,
    apr: Math.random() * 50 + 5,
  };
};

export type EnrichedPool = Awaited<ReturnType<typeof enrichPool>>;

export const useGetAllPools = () => {
  const { connection } = useConnection();

  const { isPending, data, error } = useQuery({
    queryKey: ["pools"],
    queryFn: async () => {
      const program = getReadOnlyProgram(connection);
      const [pools, tokenMap] = await Promise.all([
        program.account.pool.all(),
        getTokenMap(),
      ]);

      // One broken pool shouldn't hide all the others.
      const results = await Promise.allSettled(
        pools.map((pool) =>
          enrichPool(connection, tokenMap, pool.publicKey, pool.account)
        )
      );
      return results.flatMap((result, i) => {
        if (result.status === "fulfilled") return [result.value];
        console.error(
          `Skipping pool ${pools[i].publicKey.toString()}:`,
          result.reason
        );
        return [];
      });
    },
    refetchInterval: 30000,
  });

  return { isPending, data: data || [], error };
};

export const useGetSinglePool = (poolId: string | undefined) => {
  const { connection } = useConnection();

  return useQuery({
    queryKey: ["pool", poolId],
    queryFn: async () => {
      if (!poolId) throw new Error("Pool doesn't exist");
      const program = getReadOnlyProgram(connection);
      const poolPubKey = new PublicKey(poolId);
      const [account, tokenMap] = await Promise.all([
        program.account.pool.fetch(poolPubKey),
        getTokenMap(),
      ]);
      return enrichPool(connection, tokenMap, poolPubKey, account);
    },
    enabled: !!poolId,
  });
};
