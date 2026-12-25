import { ReactNode, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Info } from "lucide-react";
import { cn } from "@/lib/utils";

/* ---------- Token logos ---------- */

const PALETTE = [
  "bg-primary text-primary-foreground",
  "bg-foreground text-background",
  "bg-accent text-accent-foreground",
  "bg-secondary text-foreground",
];

/** Token image, or a lettered tile when there's no logo (or it fails to load). */
export function TokenLogo({
  src,
  symbol,
  size = 32,
  className,
}: {
  src?: string;
  symbol: string;
  size?: number;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const style = { width: size, height: size };

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={symbol}
        style={style}
        onError={() => setFailed(true)}
        className={cn(
          "shrink-0 rounded-full border-2 border-background bg-secondary object-cover",
          className
        )}
      />
    );
  }

  const tone = PALETTE[(symbol.charCodeAt(0) || 0) % PALETTE.length];
  return (
    <span
      style={{ ...style, fontSize: Math.max(10, size * 0.38) }}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full border-2 border-background font-mono font-bold uppercase",
        tone,
        className
      )}
      aria-label={symbol}
    >
      {symbol.replace(/[^a-z0-9]/gi, "").slice(0, 2) || "?"}
    </span>
  );
}

export function PairLogos({
  a,
  b,
  size = 32,
}: {
  a: { logoURI?: string; symbol: string };
  b: { logoURI?: string; symbol: string };
  size?: number;
}) {
  return (
    <div className="flex items-center">
      <TokenLogo src={a.logoURI} symbol={a.symbol} size={size} />
      <TokenLogo
        src={b.logoURI}
        symbol={b.symbol}
        size={size}
        className="-ml-2.5"
      />
    </div>
  );
}

/* ---------- Info hint (hover / focus tooltip) ---------- */

export function InfoHint({ text, className }: { text: string; className?: string }) {
  return (
    <span className={cn("group/hint relative inline-flex", className)}>
      <span
        tabIndex={0}
        aria-label={text}
        className="inline-flex cursor-help text-muted-foreground outline-none hover:text-primary focus-visible:text-primary"
      >
        <Info className="h-3.5 w-3.5" />
      </span>
      <span
        role="tooltip"
        className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 hidden w-60 -translate-x-1/2 border-2 border-primary bg-card p-3 text-left font-sans text-xs font-normal normal-case leading-relaxed tracking-normal text-foreground shadow-hard-sm group-hover/hint:block group-focus-within/hint:block"
      >
        {text}
      </span>
    </span>
  );
}

/* ---------- Page header ---------- */

export function PageHeader({
  eyebrow,
  title,
  description,
  backTo,
  backLabel = "Back",
  actions,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  backTo?: string;
  backLabel?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="mb-8">
      {backTo && (
        <Link
          to={backTo}
          className="eyebrow mb-5 inline-flex items-center gap-2 transition-colors hover:text-primary"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {backLabel}
        </Link>
      )}
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          {eyebrow && <p className="eyebrow mb-3 text-primary">{eyebrow}</p>}
          <h1 className="text-4xl font-bold leading-[0.95] tracking-tight text-foreground sm:text-5xl">
            {title}
          </h1>
          {description && (
            <p className="mt-3 max-w-xl text-sm text-muted-foreground sm:text-base">
              {description}
            </p>
          )}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap gap-3">{actions}</div>}
      </div>
    </header>
  );
}

/* ---------- Rows & stats ---------- */

/** Label on the left, mono value on the right, dotted rule between. */
export function StatRow({
  label,
  hint,
  children,
  className,
}: {
  label: ReactNode;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex items-baseline gap-3 py-2 text-sm", className)}>
      <span className="flex shrink-0 items-center gap-1.5 text-muted-foreground">
        {label}
        {hint && <InfoHint text={hint} />}
      </span>
      <span className="h-px flex-1 translate-y-[-3px] border-b border-dashed border-border" />
      <span className="num text-right text-foreground">{children}</span>
    </div>
  );
}

/** Big stat tile. */
export function StatTile({
  label,
  value,
  sub,
  hint,
  accent = false,
}: {
  label: ReactNode;
  value: ReactNode;
  sub?: ReactNode;
  hint?: string;
  accent?: boolean;
}) {
  return (
    <div className={cn("p-5", accent ? "panel-accent" : "panel")}>
      <p className="eyebrow flex items-center gap-1.5">
        {label}
        {hint && <InfoHint text={hint} />}
      </p>
      <p
        className={cn(
          "num mt-3 truncate text-2xl font-bold sm:text-3xl",
          accent ? "text-primary" : "text-foreground"
        )}
      >
        {value}
      </p>
      {sub && <div className="mt-2 text-xs text-muted-foreground">{sub}</div>}
    </div>
  );
}

/** Centered message block for loading / empty / error states. */
export function Notice({
  title,
  children,
  tone = "default",
}: {
  title: ReactNode;
  children?: ReactNode;
  tone?: "default" | "error";
}) {
  return (
    <div
      className={cn(
        "panel px-6 py-12 text-center",
        tone === "error" && "border-destructive"
      )}
    >
      <p
        className={cn(
          "text-lg font-bold",
          tone === "error" ? "text-destructive" : "text-foreground"
        )}
      >
        {title}
      </p>
      {children && (
        <div className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
          {children}
        </div>
      )}
    </div>
  );
}
