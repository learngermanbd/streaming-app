"use client"

import { useState } from "react"
import {
  ArrowLeft,
  RotateCw,
  Lock,
  PictureInPicture2,
  Maximize2,
  Settings,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  Check,
} from "lucide-react"
import { channels, type Match } from "@/lib/data"

export function PlayerScreen({ match, onClose }: { match: Match; onClose: () => void }) {
  const [playing, setPlaying] = useState(true)
  const [activeChannel, setActiveChannel] = useState(0)

  const title = `${match.home} Vs ${match.away}`

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black">
      <div className="relative h-full w-full overflow-hidden">
        {/* Video background */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/pitch.png" alt="Live match" className="absolute inset-0 h-full w-full object-cover" />

        {/* Top bar */}
        <div className="absolute inset-x-0 top-0 flex items-start justify-between p-4">
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              aria-label="Back"
              className="grid h-11 w-11 place-items-center rounded-full bg-black/40 backdrop-blur-sm"
            >
              <ArrowLeft className="h-6 w-6 text-white" />
            </button>
            <div className="flex items-center gap-2 rounded-full bg-black/40 px-3 py-2 backdrop-blur-sm">
              <span className="rounded bg-black/50 px-1.5 py-0.5 text-sm font-bold text-white">50:15</span>
              <span className="text-lg font-semibold text-white">{title}</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <CircleBtn label="Refresh">
              <RotateCw className="h-5 w-5 text-white" />
            </CircleBtn>
            <CircleBtn label="Lock">
              <Lock className="h-5 w-5 text-white" />
            </CircleBtn>
            <CircleBtn label="Picture in picture">
              <PictureInPicture2 className="h-5 w-5 text-white" />
            </CircleBtn>
            <CircleBtn label="Aspect ratio">
              <Maximize2 className="h-5 w-5 text-white" />
            </CircleBtn>
            <CircleBtn label="Settings">
              <Settings className="h-5 w-5 text-white" />
            </CircleBtn>
          </div>
        </div>

        {/* GO LIVE badge */}
        <div className="absolute right-4 top-[68px]">
          <span className="rounded-md bg-black/50 px-2 py-1 text-sm font-extrabold italic tracking-wide text-yellow-400">
            GO LIVE
          </span>
        </div>

        {/* Channel selector */}
        <div className="absolute inset-x-0 top-[92px]">
          <div className="no-scrollbar flex items-center gap-3 overflow-x-auto px-4">
            {channels.map((ch, i) => (
              <button
                key={ch}
                onClick={() => setActiveChannel(i)}
                className="flex shrink-0 items-center gap-2 rounded-full bg-black/40 px-5 py-2.5 backdrop-blur-sm"
              >
                {activeChannel === i && <Check className="h-4 w-4 text-cyan" />}
                <span
                  className={`text-lg font-semibold ${activeChannel === i ? "text-cyan" : "text-white"}`}
                >
                  {ch}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Center controls */}
        <div className="absolute inset-0 flex items-center justify-center gap-8">
          <CircleBtn label="Rewind 10 seconds" size="lg">
            <RotateCcw className="h-7 w-7 text-white" />
          </CircleBtn>
          <button
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? "Pause" : "Play"}
            className="grid h-16 w-16 place-items-center rounded-full bg-white/95"
          >
            {playing ? (
              <Pause className="h-7 w-7 fill-black text-black" />
            ) : (
              <Play className="h-7 w-7 fill-black text-black" />
            )}
          </button>
          <CircleBtn label="Forward 10 seconds" size="lg">
            <RotateCw className="h-7 w-7 text-white" />
          </CircleBtn>
        </div>

        {/* Bottom seekbar */}
        <div className="absolute inset-x-0 bottom-0 flex items-center gap-4 p-5">
          <span className="text-base font-semibold text-white">00:02</span>
          <div className="relative h-1.5 flex-1 rounded-full bg-white/30">
            <div className="absolute inset-y-0 left-0 w-[28%] rounded-full bg-white" />
            <div className="absolute left-[28%] top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white" />
          </div>
          <span className="text-base font-semibold text-white">00:30</span>
          <button aria-label="Volume" className="grid h-11 w-11 place-items-center rounded-full bg-black/40 backdrop-blur-sm">
            <Volume2 className="h-5 w-5 text-white" />
          </button>
        </div>
      </div>
    </div>
  )
}

function CircleBtn({
  children,
  label,
  size = "md",
}: {
  children: React.ReactNode
  label: string
  size?: "md" | "lg"
}) {
  return (
    <button
      aria-label={label}
      className={`grid place-items-center rounded-full bg-black/40 backdrop-blur-sm ${
        size === "lg" ? "h-14 w-14" : "h-11 w-11"
      }`}
    >
      {children}
    </button>
  )
}
