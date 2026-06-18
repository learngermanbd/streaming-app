"use client"

import { useState } from "react"
import {
  MonitorPlay,
  ListVideo,
  PictureInPicture2,
  Settings,
  Bug,
  Bell,
  MessageSquare,
  Copyright,
  Share2,
  Mail,
  RefreshCw,
  LogOut,
} from "lucide-react"
import { SportzfyLogo } from "./logo"

const items = [
  { icon: MonitorPlay, label: "Network Player" },
  { icon: ListVideo, label: "Playlists" },
  { icon: PictureInPicture2, label: "Floating Player" },
  { icon: Settings, label: "Video Quality Setting" },
  { icon: Bug, label: "Crash Log Dialog", toggle: true },
  { icon: Bell, label: "Notice" },
  { icon: MessageSquare, label: "Join Us" },
  { icon: Copyright, label: "Copyright" },
  { icon: Share2, label: "Share Our App" },
  { icon: Mail, label: "Email" },
  { icon: RefreshCw, label: "Update App" },
]

export function Drawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [crashLog, setCrashLog] = useState(false)

  return (
    <>
      {/* Scrim */}
      <div
        onClick={onClose}
        className={`absolute inset-0 z-40 bg-black/60 transition-opacity duration-300 ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      {/* Panel */}
      <aside
        className={`absolute inset-y-0 left-0 z-50 flex w-[78%] max-w-[330px] flex-col bg-[#0c111c]/95 backdrop-blur-sm transition-transform duration-300 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="px-6 pb-6 pt-10">
          <SportzfyLogo className="text-[40px]" />
        </div>

        <div className="no-scrollbar flex-1 overflow-y-auto pb-4">
          {items.map((it) => {
            const Icon = it.icon
            return (
              <button
                key={it.label}
                className="flex w-full items-center gap-5 px-6 py-3.5 text-left"
                onClick={() => it.toggle && setCrashLog((v) => !v)}
              >
                <Icon className="h-7 w-7 shrink-0 text-text" />
                <span className="flex-1 text-[21px] font-medium text-text">{it.label}</span>
                {it.toggle && (
                  <span
                    className={`flex h-7 w-12 items-center rounded-full p-0.5 transition-colors ${
                      crashLog ? "bg-cyan justify-end" : "bg-white/20 justify-start"
                    }`}
                  >
                    <span className="h-6 w-6 rounded-full bg-white shadow" />
                  </span>
                )}
              </button>
            )
          })}
        </div>

        <button className="flex w-full items-center gap-5 border-t border-white/10 px-6 py-5 text-left">
          <LogOut className="h-7 w-7 text-text" />
          <span className="text-[21px] font-medium text-text">Exit</span>
        </button>
      </aside>
    </>
  )
}
