import { cn } from "@/lib/utils"

function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("animate-pulse rounded-none border-2 border-border bg-secondary/60", className)}
      {...props}
    />
  )
}

export { Skeleton }
