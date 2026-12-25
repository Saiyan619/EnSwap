import {
  useAnchorWallet,
  useConnection,
  useWallet,
} from "@solana/wallet-adapter-react";
import { AnchorProvider, Program } from "@coral-xyz/anchor";
import idl from "@/idl/enswap.json";
import { EnswapAmm } from "@/idlTypes/enswapType";
import { PublicKey } from "@solana/web3.js";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { explorerTxUrl, sortMints } from "./shared";

interface initializePoolProp {
  mintAddA: string;
  mintAddB: string;
  fee: number;
}

const POOL_ACCOUNT_SIZE = 8 + 2 + 32 + 32 + 32 + 32 + 32 + 1;

/** Pool PDA for a given mint order: seeds = ["pool", mint_a, mint_b]. */
export const derivePoolAddress = (mintA: PublicKey, mintB: PublicKey) =>
  PublicKey.findProgramAddressSync(
    [Buffer.from("pool"), mintA.toBuffer(), mintB.toBuffer()],
    new PublicKey(idl.address)
  )[0];

export const useInitializePool = () => {
  const { publicKey } = useWallet();
  const wallet = useAnchorWallet();
  const { connection } = useConnection();
  const queryClient = useQueryClient();

  const initializePool = async ({
    mintAddA,
    mintAddB,
    fee,
  }: initializePoolProp): Promise<{ tx: string; poolRent: number }> => {
    if (!publicKey || !wallet) {
      throw new Error("Please connect your wallet");
    }
    const feeBps = Math.round(fee * 100);
    if (feeBps > 100) throw new Error("Fee is too high");
    if (feeBps < 0) throw new Error("Fee cannot be negative");
    if (mintAddA === mintAddB) {
      throw new Error("Cannot add the same token in a pool");
    }

    // Always create pools in sorted mint order, so one pair maps to one address.
    const [mintA, mintB] = sortMints(
      new PublicKey(mintAddA),
      new PublicKey(mintAddB)
    );

    // The program allows both A/B and B/A pools. Refuse if either already exists,
    // including old pools created before mints were sorted.
    const existing = await connection.getMultipleAccountsInfo([
      derivePoolAddress(mintA, mintB),
      derivePoolAddress(mintB, mintA),
    ]);
    if (existing.some((info) => info !== null)) {
      throw new Error("A pool for this token pair already exists");
    }

    const poolRent =
      await connection.getMinimumBalanceForRentExemption(POOL_ACCOUNT_SIZE);

    const provider = new AnchorProvider(connection, wallet, {
      commitment: "confirmed",
    });
    const program = new Program<EnswapAmm>(idl as EnswapAmm, provider);

    const tx = await program.methods
      .initializePool(feeBps)
      .accounts({
        mintA,
        mintB,
        signer: publicKey,
      })
      .rpc();

    return { tx, poolRent };
  };

  const {
    mutate: initializeNewPool,
    isPending,
    data,
  } = useMutation({
    mutationFn: initializePool,
    onSuccess: (data: { tx: string; poolRent: number }) => {
      queryClient.invalidateQueries({ queryKey: ["pools"] });
      const rentInSol = data.poolRent / 1e9;
      toast.success("Pool Created Successfully!", {
        description: `Transaction: ${data.tx}\nRent: ${rentInSol.toFixed(4)} SOL`,
        action: {
          label: "View on Explorer",
          onClick: () => window.open(explorerTxUrl(data.tx), "_blank"),
        },
      });
    },
    onError: (error: Error) => {
      console.error("Initialize pool error:", error);
      toast.error(`Failed to create pool: ${error.message}`);
    },
  });

  return { initializeNewPool, data, isPending };
};
