import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Check, Search } from "lucide-react";
import { Token } from "@/lib/data";
import { TokenLogo } from "@/global/brutal";
import { shortenAddress } from "@/program-hooks/shared";
import { cn } from "@/lib/utils";

interface TokenSelectModalProps {
  open: boolean;
  onClose: () => void;
  tokens: Token[];
  onSelect: (token: Token) => void;
  selectedToken?: Token | null;
}

export function TokenSelectModal({
  open,
  onClose,
  tokens,
  onSelect,
  selectedToken,
}: TokenSelectModalProps) {
  const [search, setSearch] = useState("");

  const query = search.trim().toLowerCase();
  const filteredTokens = tokens.filter(
    (token) =>
      token.symbol.toLowerCase().includes(query) ||
      token.name.toLowerCase().includes(query) ||
      token.mint.toString().toLowerCase() === query
  );
  const isSelected = (token: Token) =>
    !!selectedToken && selectedToken.mint.equals(token.mint);

  const popularTokens = tokens.slice(0, 4);

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-md">
        <DialogHeader className="border-b-2 border-border p-5 text-left">
          <DialogTitle className="text-xl font-bold tracking-tight text-foreground">
            Select a token
          </DialogTitle>
          <DialogDescription className="text-xs">
            Only tokens that have a pool on EnSwapp are listed.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 p-5">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search by name or paste address"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-12 bg-background pl-10 text-foreground placeholder:text-muted-foreground"
            />
          </div>

          {/* Popular tokens */}
          {popularTokens.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {popularTokens.map((token) => (
                <button
                  key={token.mint.toString()}
                  type="button"
                  onClick={() => onSelect(token)}
                  className={cn(
                    "flex items-center gap-2 border-2 py-1 pl-1 pr-3 transition-colors",
                    isSelected(token)
                      ? "border-primary bg-primary/10"
                      : "border-border hover:border-foreground"
                  )}
                >
                  <TokenLogo src={token.logoURI} symbol={token.symbol} size={24} />
                  <span className="text-sm font-semibold text-foreground">
                    {token.symbol}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Token list */}
        <div className="flex items-center justify-between border-y-2 border-border bg-background px-5 py-2">
          <span className="eyebrow">Tokens</span>
          <span className="eyebrow num">{filteredTokens.length}</span>
        </div>
        <div className="max-h-72 overflow-y-auto">
          {filteredTokens.length === 0 && (
            <p className="px-5 py-10 text-center text-sm text-muted-foreground">
              No token matches “{search}”.
            </p>
          )}
          {filteredTokens.map((token) => (
            <button
              key={token.mint.toString()}
              type="button"
              onClick={() => onSelect(token)}
              className={cn(
                "flex w-full items-center justify-between gap-3 border-b border-border px-5 py-3 text-left transition-colors last:border-b-0",
                isSelected(token)
                  ? "bg-primary/10"
                  : "hover:bg-secondary"
              )}
            >
              <div className="flex min-w-0 items-center gap-3">
                <TokenLogo src={token.logoURI} symbol={token.symbol} size={36} />
                <div className="min-w-0">
                  <div className="truncate font-bold text-foreground">
                    {token.symbol}
                  </div>
                  <div className="truncate text-xs text-muted-foreground">
                    {token.name}
                  </div>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <span className="num text-[11px] text-muted-foreground">
                  {shortenAddress(token.mint)}
                </span>
                {isSelected(token) && <Check className="h-4 w-4 text-primary" />}
              </div>
            </button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
