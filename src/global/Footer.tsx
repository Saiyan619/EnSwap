import idl from "@/idl/enswap.json";

const programId = idl.address;

export default function Footer() {
  return (
    <footer className="mt-16 border-t-2 border-border">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-6 font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <span>
          <span className="text-foreground">EnSwapp</span> · Constant-product AMM · Solana devnet
        </span>
        <a
          href={`https://explorer.solana.com/address/${programId}?cluster=devnet`}
          target="_blank"
          rel="noreferrer"
          className="transition-colors hover:text-primary"
          title={programId}
        >
          Program {programId.slice(0, 4)}…{programId.slice(-4)} ↗
        </a>
      </div>
    </footer>
  );
}
