import { useState, type ReactNode } from "react"
import { Search, ArrowUpDown, ArrowUpRight } from "lucide-react"
import { formatCurrency } from "@/lib/data"
import BackgroundGlow from "@/global/BackgroundGlow"
import Navbar from "@/global/Navbar"
import Footer from "@/global/Footer"
import { Notice, PageHeader, PairLogos, StatTile } from "@/global/brutal"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import { useGetAllPools } from "@/program-hooks/getPools"
import { Link } from "react-router-dom"

type Tab = "tokens" | "pools"
type SortKey = "name" | "price" | "tvl" | "volume" | "change"

export default function ExplorePage() {
  const { data: pools, isPending, error } = useGetAllPools();
  const [activeTab, setActiveTab] = useState<Tab>("pools")
  const [searchQuery, setSearchQuery] = useState("")
  const [sortKey, setSortKey] = useState<SortKey>("tvl")
  const [sortAsc, setSortAsc] = useState(false)

  // Mock price change data
  // const tokenData = tokens.map((t) => ({
  //   ...t,
  //   change24h: Math.random() * 20 - 10,
  //   volume24h: Math.random() * 50000000,
  //   tvl: Math.random() * 200000000,
  // }))

  //Task - remember to come back to this and work on fetching the tokens
  // const filteredTokens = tokenData.filter(
  //   (t) =>
  //     t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
  //     t.symbol.toLowerCase().includes(searchQuery.toLowerCase()),
  // )

  const filteredPools = pools.filter(
    (p) =>
      p.tokenA.symbol.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.tokenB.symbol.toLowerCase().includes(searchQuery.toLowerCase()) ||
      `${p.tokenA.symbol}/${p.tokenB.symbol}`.toLowerCase().includes(searchQuery.toLowerCase()),
  )

  // Sort pools based on selected key
  const sortedPools = [...filteredPools].sort((a, b) => {
    let aValue: any, bValue: any;
    
    switch (sortKey) {
      case "tvl":
        aValue = a.tvl;
        bValue = b.tvl;
        break;
      case "volume":
        aValue = a.volume24h;
        bValue = b.volume24h;
        break;
      case "name":
      default:
        aValue = `${a.tokenA.symbol}/${a.tokenB.symbol}`;
        bValue = `${b.tokenA.symbol}/${b.tokenB.symbol}`;
    }
    
    if (typeof aValue === 'string') {
      return sortAsc ? aValue.localeCompare(bValue) : bValue.localeCompare(aValue);
    }
    
    return sortAsc ? aValue - bValue : bValue - aValue;
  });

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc(!sortAsc)
    } else {
      setSortKey(key)
      setSortAsc(false)
    }
  }

  const shell = (children: ReactNode) => (
    <main className="relative flex min-h-screen flex-col">
      <BackgroundGlow />
      <Navbar />
      <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-10">{children}</div>
      <Footer />
    </main>
  )

  if (isPending) {
    return shell(
      <div className="space-y-3">
        <Skeleton className="h-14 w-1/3" />
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
        <Skeleton className="h-80 w-full" />
      </div>
    )
  }

  if (error) {
    return shell(
      <Notice title="Error loading pools" tone="error">
        {error.message}
      </Notice>
    )
  }

  const totalTvl = pools.reduce((sum, p) => sum + p.tvl, 0)
  const totalVolume = pools.reduce((sum, p) => sum + p.volume24h, 0)
  const uniqueTokens = new Set(
    pools.flatMap((p) => [p.tokenA.mint.toString(), p.tokenB.mint.toString()])
  ).size

  const sortHeader = (key: SortKey, label: string, className = "") => (
    <th className={cn("p-4 text-right", className)}>
      <button
        type="button"
        onClick={() => handleSort(key)}
        className={cn(
          "eyebrow ml-auto inline-flex items-center gap-1.5 transition-colors hover:text-foreground",
          sortKey === key && "text-primary"
        )}
      >
        {label}
        <ArrowUpDown className="h-3 w-3" />
      </button>
    </th>
  )

  return shell(
    <>
      <PageHeader
        eyebrow="Markets"
        title="Explore"
        description="Discover tokens and pools across the ecosystem"
      />

      {/* Overview */}
      <div className="mb-10 grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatTile label="Pools" value={pools.length} accent />
        <StatTile label="Tokens" value={uniqueTokens} />
        <StatTile label="Total TVL" value={formatCurrency(totalTvl)} />
        <StatTile label="24h Volume" value={formatCurrency(totalVolume)} />
      </div>

      {/* Tabs and search */}
      <div className="mb-4 flex flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex border-2 border-border">
          {(
            [
              ["tokens", "Tokens"],
              ["pools", `Pools (${pools.length})`],
            ] as const
          ).map(([tab, label], i) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={cn(
                "flex-1 px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-[0.12em] transition-colors sm:flex-none",
                i > 0 && "border-l-2 border-border",
                activeTab === tab
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder={`Search ${activeTab}...`}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="h-11 w-full border-2 border-border bg-background pl-10 pr-4 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
          />
        </div>
      </div>

      {/* Pools table */}
      {activeTab === "pools" && (
        <div className="panel overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px]">
              <thead className="border-b-2 border-border bg-background">
                <tr>
                  <th className="eyebrow w-12 p-4 text-left">#</th>
                  <th className="eyebrow p-4 text-left">Pool</th>
                  <th className="eyebrow p-4 text-right">Reserve A</th>
                  <th className="eyebrow p-4 text-right">Reserve B</th>
                  {sortHeader("tvl", "TVL")}
                  {sortHeader("volume", "24h Volume", "hidden md:table-cell")}
                  <th className="eyebrow hidden p-4 text-right lg:table-cell">24h Fees</th>
                  <th className="eyebrow p-4 text-right">APR</th>
                  <th className="w-10 p-4" />
                </tr>
              </thead>
              <tbody>
                {sortedPools.map((pool, index) => (
                  <tr
                    key={pool.publicKey.toString()}
                    className="group border-b border-border transition-colors last:border-b-0 hover:bg-secondary/60"
                  >
                    <td className="num p-4 text-sm text-muted-foreground">
                      {String(index + 1).padStart(2, "0")}
                    </td>
                    <td className="p-4">
                      <Link
                        to={`/explore/${pool.publicKey.toString()}`}
                        className="flex items-center gap-3"
                      >
                        <PairLogos a={pool.tokenA} b={pool.tokenB} size={30} />
                        <div className="min-w-0">
                          <p className="truncate font-bold text-foreground group-hover:text-primary">
                            {pool.tokenA.symbol}
                            <span className="text-muted-foreground">/</span>
                            {pool.tokenB.symbol}
                          </p>
                          <p className="num text-[11px] text-muted-foreground">0.3% fee</p>
                        </div>
                      </Link>
                    </td>
                    <td className="num p-4 text-right text-sm text-foreground">
                      {pool.reserves.formattedBalanceA.toFixed(4)}{" "}
                      <span className="text-muted-foreground">{pool.tokenA.symbol}</span>
                    </td>
                    <td className="num p-4 text-right text-sm text-foreground">
                      {pool.reserves.formattedBalanceB.toFixed(4)}{" "}
                      <span className="text-muted-foreground">{pool.tokenB.symbol}</span>
                    </td>
                    <td className="num p-4 text-right text-sm font-semibold text-foreground">
                      ${Number(pool.tvl.toFixed(2)).toLocaleString("en-US")}
                    </td>
                    <td className="num hidden p-4 text-right text-sm text-foreground md:table-cell">
                      {formatCurrency(pool.volume24h)}
                    </td>
                    <td className="num hidden p-4 text-right text-sm text-foreground lg:table-cell">
                      {formatCurrency(pool.fees24h)}
                    </td>
                    <td className="p-4 text-right">
                      <span className="num border-2 border-emerald-400/40 px-2 py-0.5 text-xs font-bold text-emerald-400">
                        {pool.apr.toFixed(1)}%
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      <Link
                        to={`/explore/${pool.publicKey.toString()}`}
                        aria-label="Open pool"
                        className="inline-flex text-muted-foreground transition-colors group-hover:text-primary"
                      >
                        <ArrowUpRight className="h-4 w-4" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {sortedPools.length === 0 && (
            <div className="border-t-2 border-border p-10 text-center">
              <p className="font-bold text-foreground">No pools found.</p>
              <p className="mt-1 text-sm text-muted-foreground">
                <Link to="/pool/initialize" className="text-primary underline underline-offset-4">
                  Create the first pool!
                </Link>
              </p>
            </div>
          )}
        </div>
      )}
    </>
  )
}
