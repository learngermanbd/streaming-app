"use client"

import { useState } from "react"
import { HomeScreen } from "@/components/home-screen"
import { Drawer } from "@/components/drawer"
import { PlayerScreen } from "@/components/player-screen"
import type { Match } from "@/lib/data"

export default function Page() {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [activeMatch, setActiveMatch] = useState<Match | null>(null)

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#05070c] p-0 sm:p-6">
      {/* Phone frame */}
      <div className="relative h-[100dvh] w-full max-w-[420px] overflow-hidden bg-background sm:h-[860px] sm:rounded-[2.2rem] sm:border-[10px] sm:border-black sm:shadow-2xl">
        <HomeScreen onOpenDrawer={() => setDrawerOpen(true)} onOpenPlayer={setActiveMatch} />
        <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
      </div>

      {activeMatch && <PlayerScreen match={activeMatch} onClose={() => setActiveMatch(null)} />}
    </main>
  )
}
