import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { useQuery } from "@tanstack/react-query";
import { PublicKey } from "@solana/web3.js";
import {
  getAssociatedTokenAddressSync,
  TOKEN_PROGRAM_ID,
  unpackAccount,
} from "@solana/spl-token";

export interface TokenBalance {
  /** False when the user has no associated token account for this mint. */
  exists: boolean;
  /** Raw units. 0 when the account doesn't exist. */
  amount: bigint;
}

/**
 * The connected wallet's associated-token-account balances for the given mints.
 * Returns a map keyed by mint address. Undefined while loading or with no wallet.
 */
export const useTokenBalances = (mints: (PublicKey | undefined)[]) => {
  const { connection } = useConnection();
  const { publicKey } = useWallet();
  const validMints = mints.filter((m): m is PublicKey => !!m);

  return useQuery({
    queryKey: [
      "tokenBalances",
      publicKey?.toString(),
      ...validMints.map((m) => m.toString()),
    ],
    queryFn: async () => {
      if (!publicKey) return new Map<string, TokenBalance>();
      const atas = validMints.map((mint) =>
        getAssociatedTokenAddressSync(mint, publicKey, false, TOKEN_PROGRAM_ID)
      );
      const infos = await connection.getMultipleAccountsInfo(atas);

      const balances = new Map<string, TokenBalance>();
      validMints.forEach((mint, i) => {
        const info = infos[i];
        balances.set(
          mint.toString(),
          info
            ? { exists: true, amount: unpackAccount(atas[i], info).amount }
            : { exists: false, amount: 0n }
        );
      });
      return balances;
    },
    enabled: !!publicKey && validMints.length > 0,
    refetchInterval: 30000,
  });
};
