import { EnswapAmm } from "@/idlTypes/enswapType";
import idl from "@/idl/enswap.json";
import { AnchorProvider, BN, Program } from "@coral-xyz/anchor";
import {
  useAnchorWallet,
  useConnection,
  useWallet,
} from "@solana/wallet-adapter-react";
import { PublicKey } from "@solana/web3.js";
import {
  createAssociatedTokenAccountIdempotentInstruction,
  getAssociatedTokenAddressSync,
  TOKEN_PROGRAM_ID,
} from "@solana/spl-token";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { EnrichedPool } from "./getPools";
import { explorerTxUrl } from "./shared";

interface swapProp {
  /** The pool the quote was computed against. */
  pool: EnrichedPool;
  /** Mint the user is selling. */
  mintIn: PublicKey;
  /** Raw units (already scaled by decimals). */
  rawAmountIn: bigint;
  /** Raw units (already scaled by decimals). */
  rawMinAmountOut: bigint;
}

export const useSwap = () => {
  const wallet = useAnchorWallet();
  const { connection } = useConnection();
  const { publicKey } = useWallet();
  const queryClient = useQueryClient();

  const swap = async ({
    pool,
    mintIn,
    rawAmountIn,
    rawMinAmountOut,
  }: swapProp) => {
    if (!wallet || !publicKey) {
      throw new Error("Wallet is not connected");
    }

    const provider = new AnchorProvider(connection, wallet, {
      commitment: "confirmed",
    });
    const program = new Program<EnswapAmm>(idl as EnswapAmm, provider);

    // Use the pool's own mint order: the pool PDA is derived from
    // [mint_a, mint_b] exactly as they were given at initialization.
    const { mintA, mintB, tokenReserveA, tokenReserveB } = pool.account;
    const isInputA = mintIn.equals(mintA);
    if (!isInputA && !mintIn.equals(mintB)) {
      throw new Error("Selected token is not part of this pool");
    }
    const mintOut = isInputA ? mintB : mintA;

    const userSrcTokenAcc = getAssociatedTokenAddressSync(
      mintIn,
      publicKey,
      false,
      TOKEN_PROGRAM_ID
    );
    const userDstTokenAcc = getAssociatedTokenAddressSync(
      mintOut,
      publicKey,
      false,
      TOKEN_PROGRAM_ID
    );

    // Contract naming: token_reserve_src is the reserve the user receives FROM
    // (same mint as the output), token_reserve_dst receives the user's input.
    const tokenReserveSrc = isInputA ? tokenReserveB : tokenReserveA;
    const tokenReserveDst = isInputA ? tokenReserveA : tokenReserveB;

    return program.methods
      .swap(new BN(rawAmountIn.toString()), new BN(rawMinAmountOut.toString()))
      .accounts({
        mintA,
        mintB,
        userSrcTokenAcc,
        userDstTokenAcc,
        tokenReserveSrc,
        tokenReserveDst,
        signer: publicKey,
      })
      // The program doesn't create the output token account. Create it if it
      // doesn't exist yet (no-op when it does).
      .preInstructions([
        createAssociatedTokenAccountIdempotentInstruction(
          publicKey,
          userDstTokenAcc,
          publicKey,
          mintOut,
          TOKEN_PROGRAM_ID
        ),
      ])
      .rpc();
  };

  const { mutate: swapToken, isPending } = useMutation({
    mutationFn: swap,
    onSuccess: (signature) => {
      queryClient.invalidateQueries({ queryKey: ["pools"] });
      queryClient.invalidateQueries({ queryKey: ["pool"] });
      queryClient.invalidateQueries({ queryKey: ["tokenBalances"] });
      toast.success("Token Swapped Successfully!", {
        description: `Transaction: ${signature}`,
        action: {
          label: "View on Explorer",
          onClick: () => window.open(explorerTxUrl(signature), "_blank"),
        },
      });
    },
    onError: (error: Error) => {
      console.error("Swap error:", error);
      toast.error(`Failed to swap tokens: ${error.message}`);
    },
  });

  return { swapToken, isPending };
};
