export function SportzfyLogo({ className = "" }: { className?: string }) {
  return (
    <span
      className={`select-none font-extrabold italic tracking-tight ${className}`}
      style={{
        fontFamily: "var(--font-sans)",
        background: "linear-gradient(180deg, #7fe7f5 0%, #2bbbd6 55%, #1186a8 100%)",
        WebkitBackgroundClip: "text",
        WebkitTextFillColor: "transparent",
        textShadow: "0 1px 0 rgba(0,0,0,0.35)",
        filter: "drop-shadow(1px 1px 0 #c93a6b)",
      }}
    >
      Sportzfy
    </span>
  )
}
