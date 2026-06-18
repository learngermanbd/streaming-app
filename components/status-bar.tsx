import { Bluetooth, Wifi } from "lucide-react"

export function StatusBar() {
  return (
    <div className="flex items-center justify-between px-5 pt-3 pb-1 text-text text-sm">
      <div className="flex items-center gap-2">
        <span className="font-medium tracking-wide">12:14</span>
        <span className="text-text-dim text-xs">◈</span>
      </div>
      <div className="flex items-center gap-1.5">
        <span className="text-[11px] leading-3 text-text-dim text-right">
          11.8
          <br />
          KB/s
        </span>
        <Bluetooth className="h-3.5 w-3.5" />
        <div className="flex items-end gap-px">
          <span className="text-[9px] mr-0.5 self-start">4G+</span>
          <span className="h-1.5 w-0.5 bg-text" />
          <span className="h-2 w-0.5 bg-text" />
          <span className="h-2.5 w-0.5 bg-text" />
          <span className="h-3 w-0.5 bg-text" />
        </div>
        <div className="flex items-end gap-px">
          <span className="text-[9px] mr-0.5 self-start">4G</span>
          <span className="h-1.5 w-0.5 bg-text" />
          <span className="h-2 w-0.5 bg-text" />
          <span className="h-2.5 w-0.5 bg-text" />
          <span className="h-3 w-0.5 bg-text" />
        </div>
        <Wifi className="h-3.5 w-3.5" />
        <div className="flex items-center gap-0.5 rounded-[3px] bg-[#22c55e] px-1 py-px">
          <span className="text-[10px] font-bold text-black">82</span>
        </div>
      </div>
    </div>
  )
}
