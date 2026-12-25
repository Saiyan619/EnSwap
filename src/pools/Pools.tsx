import { Button } from "@/components/ui/button"
import { Plus } from "lucide-react"
import BackgroundGlow from "@/global/BackgroundGlow"
import { PoolCard } from "./components/PoolCard"
import { Link } from "react-router-dom"
import Navbar from "@/global/Navbar"
import Footer from "@/global/Footer"
import { useUserPositions } from "@/program-hooks/userPositions"
import { Skeleton } from "@/components/ui/skeleton"
import { useWallet } from "@solana/wallet-adapter-react"
import { useWalletModal } from "@solana/wallet-adapter-react-ui"
import { Notice, PageHeader } from "@/global/brutal"

const steps = [
  {
    n: "01",
    title: "Deposit a pair",
    body: "Add both tokens of a pool at its current ratio. An empty pool takes any ratio and you set the price.",
  },
  {
    n: "02",
    title: "Receive LP tokens",
    body: "They represent your share of the pool. Every swap pays a fee into the reserves, growing that share's value.",
  },
  {
    n: "03",
    title: "Burn to withdraw",
    body: "Return LP tokens at any time to take out your portion of both reserves.",
  },
]

export default function PoolPage() {
  const { data, isPending } = useUserPositions()
  const { connected } = useWallet()
  const { setVisible: openWalletModal } = useWalletModal()
  return (
    <main className="relative flex min-h-screen flex-col">
      <BackgroundGlow />
      <Navbar />
      <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-10">
        <PageHeader
          eyebrow="Liquidity"
          title="Pools"
          description="Provide liquidity and earn fees on every trade."
          actions={
            <Button asChild size="lg" className="font-mono text-xs uppercase tracking-[0.12em]">
              <Link to="/pool/initialize">
                <Plus className="h-4 w-4" />
                Create pool
              </Link>
            </Button>
          }
        />

        {/* My positions section */}
        <div className="mb-4 flex items-center justify-between border-b-2 border-border pb-3">
          <h2 className="text-xl font-bold tracking-tight text-foreground">Your positions</h2>
          {connected && data && (
            <span className="num border-2 border-primary px-2 py-0.5 text-xs font-bold text-primary">
              {data.length}
            </span>
          )}
        </div>

        <div className="mb-14">
          {!connected ? (
            <Notice title="Connect your wallet to see your positions">
              <Button onClick={() => openWalletModal(true)} className="mt-4 font-mono text-xs uppercase tracking-[0.12em]">
                Connect wallet
              </Button>
            </Notice>
          ) : !isPending && data && data.length === 0 ? (
            <Notice title="You have no liquidity positions yet">
              Pick a pool on the{" "}
              <Link to="/explore" className="text-primary underline underline-offset-4">
                Explore
              </Link>{" "}
              page to add liquidity, or create a new one.
            </Notice>
          ) : data ? (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {data.map((pool) => (
                <PoolCard key={pool.poolId} pool={pool} />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              <Skeleton className="h-[260px]" />
              <Skeleton className="h-[260px]" />
              <Skeleton className="h-[260px]" />
            </div>
          )}
        </div>

        {/* How it works */}
        <section>
          <p className="eyebrow mb-4">How liquidity works</p>
          <ol className="grid grid-cols-1 border-2 border-border md:grid-cols-3">
            {steps.map((step, i) => (
              <li
                key={step.n}
                className={`p-6 ${i > 0 ? "border-t-2 border-border md:border-l-2 md:border-t-0" : ""}`}
              >
                <span className="num text-4xl font-bold text-primary">{step.n}</span>
                <p className="mt-4 font-bold text-foreground">{step.title}</p>
                <p className="mt-1 text-sm text-muted-foreground">{step.body}</p>
              </li>
            ))}
          </ol>
        </section>
      </div>
      <Footer />
    </main>
  )
}
