export function CategoryIcon({ name, className = "" }: { name: string; className?: string }) {
  const common = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.6,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  }
  switch (name) {
    case "all":
      return (
        <svg viewBox="0 0 24 24" className={className} {...common}>
          <path d="M20 12a8 8 0 1 1-3.2-6.4" />
          <path d="M20 4v4h-4" />
        </svg>
      )
    case "cricket":
      return (
        <svg viewBox="0 0 24 24" className={className} {...common}>
          <path d="M14.5 3.5 8 10l2.5 2.5L17 6z" />
          <path d="m8.5 12.5-4.2 4.2a1.4 1.4 0 0 0 2 2l4.2-4.2" />
          <circle cx="18.5" cy="16.5" r="2" />
        </svg>
      )
    case "football":
      return (
        <svg viewBox="0 0 24 24" className={className} {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="m12 7 3 2.2-1.1 3.6h-3.8L9 9.2z" />
          <path d="M12 7V3.5M15 9.2l3.3-1M13.9 12.8l2 3M10.1 12.8l-2 3M9 9.2l-3.3-1" />
        </svg>
      )
    case "motorsport":
      return (
        <svg viewBox="0 0 24 24" className={className} {...common}>
          <path d="M3 13c1-2.5 3-4 6-4h3l3 2h4a2 2 0 0 1 2 2v2h-3" />
          <path d="M3 13v3h2" />
          <circle cx="8" cy="17" r="2" />
          <circle cx="17" cy="17" r="2" />
        </svg>
      )
    default:
      return null
  }
}
