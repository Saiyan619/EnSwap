import type { ReactNode } from "react"
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from "recharts"
import { InfoHint } from "@/global/brutal"
import { formatCurrency } from "@/lib/data"

// Mock chart data
const tvlData = Array.from({ length: 30 }, (_, i) => ({
  date: `Day ${i + 1}`,
  value: 180000000 + Math.random() * 65000000,
}))

const volumeData = Array.from({ length: 30 }, (_, i) => ({
  date: `Day ${i + 1}`,
  value: Math.random() * 90000000,
}))

const liquidityDistribution = Array.from({ length: 20 }, (_, i) => ({
  price: 1800 + i * 10,
  liquidity: Math.random() * 50000000,
}))

const AMBER = "hsl(45 93% 58%)"
const GRID = "hsl(38 12% 22% / 0.6)"
const AXIS = "hsl(38 8% 58%)"
const axisTick = { fontSize: 11, fontFamily: "JetBrains Mono, monospace", fill: AXIS }

const tooltipStyle = {
  contentStyle: {
    backgroundColor: "hsl(35 10% 7%)",
    border: `2px solid ${AMBER}`,
    borderRadius: 0,
    boxShadow: `3px 3px 0 0 ${AMBER}`,
    fontFamily: "JetBrains Mono, monospace",
    fontSize: 12,
  },
  labelStyle: { color: AXIS, marginBottom: 4 },
  itemStyle: { color: "hsl(40 20% 94%)" },
  cursor: { fill: "hsl(45 93% 58% / 0.08)", stroke: AMBER, strokeWidth: 1 },
}

function TimeframeToggle() {
  return (
    <div className="flex border-2 border-border">
      <button className="px-3 py-1 font-mono text-[11px] font-semibold text-muted-foreground hover:text-foreground">
        1D
      </button>
      <button className="border-x-2 border-border bg-primary px-3 py-1 font-mono text-[11px] font-bold text-primary-foreground">
        7D
      </button>
      <button className="px-3 py-1 font-mono text-[11px] font-semibold text-muted-foreground hover:text-foreground">
        30D
      </button>
    </div>
  )
}

function ChartPanel({
  title,
  hint,
  action,
  children,
  className = "",
}: {
  title: string
  hint?: string
  action?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <div className={`panel ${className}`}>
      <div className="flex items-center justify-between gap-3 border-b-2 border-border px-5 py-3">
        <h2 className="eyebrow flex items-center gap-1.5">
          {title}
          {hint && <InfoHint text={hint} />}
        </h2>
        {action}
      </div>
      <div className="p-4 pt-6">{children}</div>
    </div>
  )
}

export function PoolCharts() {
  return (
    <>
      <div className="mb-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* TVL Chart */}
        <ChartPanel title="TVL" action={<TimeframeToggle />}>
          <ResponsiveContainer width="100%" height={250}>
            <AreaChart data={tvlData}>
              <CartesianGrid stroke={GRID} vertical={false} />
              <XAxis dataKey="date" stroke={GRID} tick={axisTick} tickLine={false} />
              <YAxis
                stroke={GRID}
                tick={axisTick}
                tickLine={false}
                tickFormatter={(value:string) => `$${(Number(value) / 1000000).toFixed(0)}M`}
              />
              <Tooltip
                {...tooltipStyle}
                formatter={(value: number) => [`${formatCurrency(value)}`, "TVL"]}
              />
              <Area type="linear" dataKey="value" stroke={AMBER} strokeWidth={2} fill={AMBER} fillOpacity={0.12} />
            </AreaChart>
          </ResponsiveContainer>
        </ChartPanel>

        {/* Volume Chart */}
        <ChartPanel title="Volume" action={<TimeframeToggle />}>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={volumeData}>
              <CartesianGrid stroke={GRID} vertical={false} />
              <XAxis dataKey="date" stroke={GRID} tick={axisTick} tickLine={false} />
              <YAxis
                stroke={GRID}
                tick={axisTick}
                tickLine={false}
                tickFormatter={(value:number) => `$${(value / 1000000).toFixed(0)}M`}
              />
              <Tooltip
                {...tooltipStyle}
                formatter={(value: number) => [`${formatCurrency(value)}`, "Volume"]}
              />
              <Bar dataKey="value" fill={AMBER} radius={0} />
            </BarChart>
          </ResponsiveContainer>
        </ChartPanel>
      </div>

      {/* Liquidity Distribution Chart */}
      <ChartPanel
        title="Liquidity Distribution"
        hint="How the pool's liquidity is spread across price levels."
        className="mb-8"
      >
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={liquidityDistribution}>
            <CartesianGrid stroke={GRID} vertical={false} />
            <XAxis
              dataKey="price"
              stroke={GRID}
              tick={axisTick}
              tickLine={false}
              label={{ value: "Price", position: "insideBottom", offset: -5, fill: AXIS, fontSize: 11 }}
            />
            <YAxis
              stroke={GRID}
              tick={axisTick}
              tickLine={false}
              tickFormatter={(value:number) => `$${(value / 1000000).toFixed(0)}M`}
            />
            <Tooltip
              {...tooltipStyle}
              formatter={(value: number) => [`${formatCurrency(value)}`, "Liquidity"]}
            />
            <Bar dataKey="liquidity" fill={AMBER} radius={0} />
          </BarChart>
        </ResponsiveContainer>
      </ChartPanel>
    </>
  )
}
