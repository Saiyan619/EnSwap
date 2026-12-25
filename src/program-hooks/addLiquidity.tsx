import idl from "@/idl/enswap.json";
import { AnchorProvider, BN, Program } from "@coral-xyz/anchor";
import {
  useAnchorWallet,
  useConnection,
  useWallet,
} from "@solana/wallet-adapter-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { PublicKey } from "@solana/web3.js";
import { toast } from "sonner";
import { EnswapAmm } from "@/idlTypes/enswapType";
import { explorerTxUrl } from "./shared";

interface addLiquidityProp {
  /** Raw units (already scaled by token A decimals). */
  rawMaxAmountA: bigint;
  /** Raw units (already scaled by token B decimals). */
  rawMaxAmountB: bigint;
  /** Raw LP units. Ignored by the program on the first deposit. */
  rawMinLpTokens: bigint;
  /** Must be the pool's stored mint_a / mint_b, in that order. */
  mintA: PublicKey;
  mintB: PublicKey;
}

export const useAddLiquidity = () => {
  const wallet = useAnchorWallet();
  const { connection } = useConnection();
  const { publicKey } = useWallet();
  const queryClient = useQueryClient();

  const addLiquidity = async ({
    rawMaxAmountA,
    rawMaxAmountB,
    rawMinLpTokens,
    mintA,
    mintB,
  }: addLiquidityProp) => {
    if (!wallet || !publicKey) {
      throw new Error("Wallet not connected");
    }

    const provider = new AnchorProvider(connection, wallet, {
      commitment: "confirmed",
    });
    const program = new Program<EnswapAmm>(idl as EnswapAmm, provider);

    return program.methods
      .addLiquidity(
        new BN(rawMaxAmountA.toString()),
        new BN(rawMaxAmountB.toString()),
        new BN(rawMinLpTokens.toString())
      )
      .accounts({
        mintA,
        mintB,
        signer: publicKey,
      })
      .rpc();
  };

  const { mutate: addNewLiquidity, isPending } = useMutation({
    mutationFn: addLiquidity,
    onSuccess: (signature) => {
      queryClient.invalidateQueries({ queryKey: ["pools"] });
      queryClient.invalidateQueries({ queryKey: ["pool"] });
      queryClient.invalidateQueries({ queryKey: ["userPositions"] });
      queryClient.invalidateQueries({ queryKey: ["tokenBalances"] });
      toast.success("Pool Funded Successfully!", {
        description: `Transaction: ${signature}`,
        action: {
          label: "View on Explorer",
          onClick: () => window.open(explorerTxUrl(signature), "_blank"),
        },
      });
    },
    onError: (error: Error) => {
      console.error("Add liquidity error:", error);
      toast.error(`Failed to fund pool: ${error.message}`);
    },
  });

  return { addNewLiquidity, isPending };
};
