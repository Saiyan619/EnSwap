import "./App.css";
import BackgroundGlow from "./global/BackgroundGlow";
import Navbar from "./global/Navbar";
import Footer from "./global/Footer";
import { SwapCard } from "./swap/Swap";

const facts = [
  {
    n: "01",
    title: "x · y = k pricing",
    body: "Every pool holds two reserves. The price moves along a constant-product curve as you trade.",
  },
  {
    n: "02",
    title: "Fee set per pool",
    body: "The pool creator picks the fee tier. It's taken from your input and stays in the pool for LPs.",
  },
  {
    n: "03",
    title: "Slippage-protected",
    body: "Your transaction reverts on-chain if you'd receive less than the minimum shown.",
  },
];

function App() {
  return (
    <div className="relative flex min-h-screen flex-col overflow-x-clip">
      <BackgroundGlow />
      <Navbar />

      <main className="mx-auto grid w-full max-w-7xl flex-1 items-start gap-12 px-4 py-10 lg:grid-cols-[1fr_minmax(0,480px)] lg:gap-16 lg:py-16">
        {/* Left: context */}
        <section className="order-2 lg:order-1 lg:pt-4">
          <h1 className="text-5xl font-bold leading-[0.9] tracking-tighter text-foreground sm:text-7xl">
            Swap
            <br />
            tokens,
            <br />
            <span className="text-primary">on-chain.</span>
          </h1>
          <p className="mt-6 max-w-md text-base text-muted-foreground">
            No order books and no middlemen. Trade directly against liquidity
            pools run by the EnSwapp program.
          </p>

          <ol className="mt-10 max-w-lg divide-y-2 divide-border border-y-2 border-border">
            {facts.map((fact) => (
              <li key={fact.n} className="grid grid-cols-[3rem_1fr] gap-4 py-5">
                <span className="num text-sm font-bold text-primary">{fact.n}</span>
                <div>
                  <p className="font-semibold text-foreground">{fact.title}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{fact.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* Right: the swap card */}
        <section className="order-1 w-full lg:order-2 lg:sticky lg:top-24">
          <SwapCard />
        </section>
      </main>

      <Footer />
    </div>
  );
}

export default App;
