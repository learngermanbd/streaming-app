export function Flag({ code, size = 72 }: { code: string; size?: number }) {
  return (
    <span
      className="inline-block shrink-0 overflow-hidden rounded-full border border-white/10 bg-surface-2"
      style={{ width: size, height: size }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`https://flagcdn.com/w160/${code}.png`}
        alt={`${code} flag`}
        width={size}
        height={size}
        className="h-full w-full object-cover"
        crossOrigin="anonymous"
      />
    </span>
  )
}
