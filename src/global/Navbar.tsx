import { Link, NavLink } from "react-router-dom";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import { Dropdown } from "./Dropdown";
import { cn } from "@/lib/utils";

const navItems = [
  { label: "Swap", href: "/" },
  { label: "Explore", href: "/explore" },
  { label: "Pool", href: "/pool" },
];

export default function Navbar() {
  return (
    <header className="sticky top-0 z-50 border-b-2 border-border bg-background/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4">
        {/* Logo + nav */}
        <div className="flex h-full items-center gap-8">
          <Link to="/" className="group flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center border-2 border-primary bg-primary font-mono text-sm font-bold text-primary-foreground transition-transform group-hover:-rotate-6">
              EN
            </span>
            <span className="text-lg font-bold tracking-tight text-foreground">
              EnSwapp
            </span>
          </Link>

          <nav className="hidden h-full items-stretch md:flex">
            {navItems.map((item) => (
              <NavLink
                key={item.label}
                to={item.href}
                end={item.href === "/"}
                className={({ isActive }) =>
                  cn(
                    "relative flex items-center px-4 font-mono text-xs font-semibold uppercase tracking-[0.14em] transition-colors",
                    isActive
                      ? "text-primary after:absolute after:inset-x-3 after:bottom-[-2px] after:h-[3px] after:bg-primary"
                      : "text-muted-foreground hover:text-foreground"
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Right side */}
        <div className="flex items-center gap-3">
          <span
            className="hidden items-center gap-2 border-2 border-border px-2.5 py-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground sm:inline-flex"
            title="All transactions run on Solana devnet"
          >
            <span className="h-1.5 w-1.5 bg-primary" />
            Devnet
          </span>
          <WalletMultiButton />
          <div className="md:hidden">
            <Dropdown />
          </div>
        </div>
      </div>
    </header>
  );
}
