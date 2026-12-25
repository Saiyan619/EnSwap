import { Token } from "@/lib/data";
import { ChevronDown } from "lucide-react";
import { shortenAddress } from "@/program-hooks/shared";
import { TokenLogo } from "@/global/brutal";
import { cn } from "@/lib/utils";

interface TokenInputProps {
  label: string;
  token: Token;
  amount: string;
  onAmountChange: (value: string) => void;
  onTokenClick: () => void;
  readOnly?: boolean;
}

export function TokenInput({
  label,
  token,
  amount,
  onAmountChange,
  onTokenClick,
  readOnly = false,
}: TokenInputProps) {
  return (
    <div
      className={cn(
        "well p-4 transition-colors",
        readOnly ? "bg-secondary/40" : "focus-within:border-primary"
      )}
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <span className="eyebrow">{label}</span>
        <span
          className="num text-[11px] text-muted-foreground"
          title={token?.mint.toString()}
        >
          {token ? shortenAddress(token.mint) : "-"}
        </span>
      </div>
      <div className="flex items-center justify-between gap-3">
        <input
          type="text"
          inputMode="decimal"
          placeholder="0"
          value={amount}
          onChange={(e) => onAmountChange(e.target.value)}
          readOnly={readOnly}
          aria-label={label}
          className={cn(
            "num w-0 flex-1 bg-transparent text-3xl font-semibold placeholder:text-muted-foreground/40 focus:outline-none sm:text-4xl",
            readOnly ? "text-foreground/90" : "text-foreground"
          )}
        />
        <button
          type="button"
          onClick={onTokenClick}
          className="flex shrink-0 items-center gap-2 border-2 border-border bg-card py-1.5 pl-1.5 pr-2.5 transition-colors hover:border-primary"
        >
          <TokenLogo src={token?.logoURI} symbol={token?.symbol ?? "?"} size={28} />
          <span className="max-w-[7rem] truncate font-bold text-foreground">
            {token?.symbol}
          </span>
          <ChevronDown className="h-4 w-4 text-muted-foreground" />
        </button>
      </div>
      {amount && (
        <div className="num mt-2 text-xs text-muted-foreground">
          ~$
          {(
            Number.parseFloat(amount || "0") *
            (token?.symbol === "ETH" ? 1850 : 1)
          ).toLocaleString()}
        </div>
      )}
    </div>
  );
}
