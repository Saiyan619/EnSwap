import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowDownUp, Settings2, AlertTriangle } from "lucide-react";
import { useWallet } from "@solana/wallet-adapter-react";
import { useWalletModal } from "@solana/wallet-adapter-react-ui";
import { TokenInput } from "./components/TokenInput";
import { TokenSelectModal } from "./components/TokenSelectModal";
import { useAllTokens, useSwapQuote } from "@/program-hooks/allToken";
import { useSwap } from "@/program-hooks/swap";
import { Skeleton } from "@/components/ui/skeleton";
import { Token } from "@/lib/data";
import { StatRow } from "@/global/brutal";
import { cn } from "@/lib/utils";

const sameToken = (a?: Token, b?: Token) => !!a && !!b && a.mint.equals(b.mint);

export function SwapCard() {
  const { tokens, isLoading } = useAllTokens();
  const { swapToken, isPending } = useSwap();
  const { connected } = useWallet();
  const { setVisible: openWalletModal } = useWalletModal();

  const [fromToken, setFromToken] = useState<Token | undefined>(undefined);
  const [toToken, setToToken] = useState<Token | undefined>(undefined);
  const [fromAmount, setFromAmount] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [selectingFor, setSelectingFor] = useState<"from" | "to">("from");
  const [slippage, setSlippage] = useState(0.5);
  const [showSettings, setShowSettings] = useState(false);

  // Set initial tokens once they load
  useEffect(() => {
    if (tokens.length >= 2 && !fromToken && !toToken) {
      setFromToken(tokens[0]);
      setToToken(tokens[1]);
    }
  }, [tokens, fromToken, toToken]);

  const swapQuote = useSwapQuote(
    fromToken?.mint ?? null,
    toToken?.mint ?? null,
    fromAmount,
    slippage
  );
  const toAmount = swapQuote.outputText;

  const handleSwapTokens = () => {
    setFromToken(toToken);
    setToToken(fromToken);
    setFromAmount(toAmount);
  };

  const handleTokenSelect = (token: Token) => {
    if (selectingFor === "from") {
      if (sameToken(token, toToken)) setToToken(fromToken);
      setFromToken(token);
    } else {
      if (sameToken(token, fromToken)) setFromToken(toToken);
      setToToken(token);
    }
    setModalOpen(false);
  };

  const openTokenModal = (type: "from" | "to") => {
    setSelectingFor(type);
    setModalOpen(true);
  };

  const swap = () => {
    if (!fromToken || !swapQuote.pool || !swapQuote.isValid) return;
    swapToken({
      pool: swapQuote.pool,
      mintIn: fromToken.mint,
      rawAmountIn: swapQuote.rawAmountIn,
      rawMinAmountOut: swapQuote.rawMinimumReceived,
    });
  };

  const formatSpotPrice = (price: number) => {
    if (!fromToken || !toToken || price === 0) return "0";
    if (price < 0.0001) {
      return `1 ${toToken.symbol} = ${(1 / price).toFixed(2)} ${fromToken.symbol}`;
    }
    return `1 ${fromToken.symbol} = ${price.toFixed(6)} ${toToken.symbol}`;
  };

  if (isLoading) {
    return (
      <div className="w-full space-y-3">
        <Skeleton className="h-10 w-1/3" />
        <Skeleton className="h-[132px] w-full" />
        <Skeleton className="h-[132px] w-full" />
        <Skeleton className="h-14 w-full" />
      </div>
    );
  }

  if (!fromToken || !toToken) {
    return (
      <div className="panel-accent w-full p-8">
        <p className="eyebrow mb-3 text-primary">Nothing to swap yet</p>
        <p className="text-2xl font-bold leading-tight text-foreground">
          No pools exist on this program.
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          Create a pool and add liquidity to it, then come back here to swap.
        </p>
        <Link to="/pool/initialize" className="btn-cta mt-6">
          Create a pool
        </Link>
      </div>
    );
  }

  const noPool = !swapQuote.pool;

  const buttonLabel = () => {
    if (isPending) return "Swapping...";
    if (noPool) return "No pool for this pair";
    if (!fromAmount) return "Enter an amount";
    if (swapQuote.error) return swapQuote.error;
    if (!connected) return "Connect wallet";
    return "Swap";
  };

  const priceImpactTone =
    swapQuote.priceImpact > 5
      ? "text-destructive"
      : swapQuote.priceImpact > 1
        ? "text-primary"
        : "text-emerald-400";

  return (
    <div className="w-full">
      {/* Card header */}
      <div className="mb-3 flex items-end justify-between">
        <div>
          <p className="eyebrow">Trade</p>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">Swap</h2>
        </div>
        <button
          type="button"
          onClick={() => setShowSettings(!showSettings)}
          aria-expanded={showSettings}
          className={cn(
            "flex h-10 items-center gap-2 border-2 px-3 font-mono text-xs font-semibold transition-colors",
            showSettings
              ? "border-primary text-primary"
              : "border-border text-muted-foreground hover:border-foreground hover:text-foreground"
          )}
        >
          <Settings2 className="h-4 w-4" />
          {slippage}%
        </button>
      </div>

      {/* Slippage Settings */}
      {showSettings && (
        <div className="panel mb-3 p-4">
          <p className="eyebrow mb-3">Slippage tolerance</p>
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
          <p className="mt-3 text-xs text-muted-foreground">
            The swap reverts if the price moves against you by more than this
            before it confirms.
          </p>
          {slippage > 1 && (
            <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-primary">
              <AlertTriangle className="h-3.5 w-3.5" />
              High slippage tolerance may result in unfavorable rates
            </p>
          )}
        </div>
      )}

      {/* Swap card */}
      <div className="panel-accent p-3">
        <TokenInput
          label="You pay"
          token={fromToken}
          amount={fromAmount}
          onAmountChange={setFromAmount}
          onTokenClick={() => openTokenModal("from")}
        />

        <div className="relative z-10 -my-[11px] flex justify-center">
          <button
            type="button"
            onClick={handleSwapTokens}
            aria-label="Flip tokens"
            className="flex h-10 w-10 items-center justify-center border-2 border-primary bg-card text-primary transition-transform hover:rotate-180 hover:bg-primary hover:text-primary-foreground"
          >
            <ArrowDownUp className="h-4 w-4" />
          </button>
        </div>

        <TokenInput
          label="You receive"
          token={toToken}
          amount={toAmount}
          onAmountChange={() => {}}
          onTokenClick={() => openTokenModal("to")}
          readOnly
        />

        {/* Swap details */}
        {fromAmount && swapQuote.isValid && (
          <div className="mt-3 border-2 border-border px-4 py-2">
            <StatRow
              label="Rate"
              hint="Current pool price, before your trade moves it."
            >
              <span className="text-xs">{formatSpotPrice(swapQuote.spotPrice)}</span>
            </StatRow>
            <StatRow
              label="Price impact"
              hint="How much your trade moves the pool price. Bigger trades against smaller pools move it more."
            >
              <span className={cn("font-semibold", priceImpactTone)}>
                {swapQuote.priceImpact < 0.01
                  ? "<0.01%"
                  : `${swapQuote.priceImpact.toFixed(2)}%`}
              </span>
            </StatRow>
            <StatRow
              label="Minimum received"
              hint={`The least you'll get with your ${slippage}% slippage tolerance. If the output would be lower, the transaction reverts.`}
            >
              <span className="font-semibold">
                {swapQuote.minimumReceived.toFixed(6)} {toToken.symbol}
              </span>
            </StatRow>
            <StatRow
              label={`Fee · ${swapQuote.feeBps / 100}%`}
              hint="Charged on your input by the pool and paid to liquidity providers."
            >
              {swapQuote.fee.toFixed(6)} {fromToken.symbol}
            </StatRow>
          </div>
        )}

        {/* High price impact warning */}
        {swapQuote.isValid && swapQuote.priceImpact > 5 && (
          <div className="mt-3 flex items-start gap-3 border-2 border-destructive bg-destructive/10 p-3">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
            <p className="text-xs text-foreground">
              <span className="font-bold text-destructive">High price impact.</span>{" "}
              Consider reducing your swap amount.
            </p>
          </div>
        )}

        <div className="mt-3">
          {!connected && swapQuote.isValid ? (
            <button
              type="button"
              className="btn-cta"
              onClick={() => openWalletModal(true)}
            >
              Connect wallet
            </button>
          ) : (
            <button
              type="button"
              className="btn-cta"
              disabled={!swapQuote.isValid || isPending}
              onClick={swap}
            >
              {buttonLabel()}
            </button>
          )}
        </div>
      </div>

      <TokenSelectModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        tokens={tokens}
        onSelect={handleTokenSelect}
        selectedToken={selectingFor === "from" ? fromToken : toToken}
      />
    </div>
  );
}
