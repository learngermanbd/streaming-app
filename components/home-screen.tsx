"use client"

import { useState } from "react"
import { Menu, Star, RotateCw, LogIn, Home, Grid2x2, PlaySquare } from "lucide-react"
import { StatusBar } from "./status-bar"
import { SportzfyLogo } from "./logo"
import { Flag } from "./flag"
import { CategoryIcon } from "./category-icons"
import { categories, matches, type Match } from "@/lib/data"

const tabs = [
  { label: "Recent", count: 6 },
  { label: "Live", count: 5 },
  { label: "Upcoming", count: 8 },
]

export function HomeScreen({
  onOpenDrawer,
  onOpenPlayer,
}: {
  onOpenDrawer: () => void
  onOpenPlayer: (m: Match) => void
}) {
  const [activeTab, setActiveTab] = useState(0)
  const [activeCat, setActiveCat] = useState(0)

  return (
    <div className="flex h-full flex-col bg-background text-text">
      <StatusBar />

      {/* Header */}
      <header className="flex items-center justify-between px-4 py-2.5">
        <button onClick={onOpenDrawer} aria-label="Open menu" className="p-1.5">
          <Menu className="h-7 w-7" />
        </button>
        <SportzfyLogo className="text-[30px]" />
        <div className="flex items-center gap-2.5">
          <button aria-label="Favorites" className="grid h-11 w-11 place-items-center rounded-full bg-white/[0.06]">
            <Star className="h-5 w-5" />
          </button>
          <button aria-label="Refresh" className="grid h-11 w-11 place-items-center rounded-full bg-white/[0.06]">
            <RotateCw className="h-5 w-5" />
          </button>
          <button aria-label="Login" className="grid h-11 w-11 place-items-center rounded-full bg-white/[0.06]">
            <LogIn className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Marquee banner */}
      <div className="mx-3 overflow-hidden rounded-xl border border-border bg-surface/60 py-3">
        <div className="animate-marquee text-[17px] font-semibold text-text-dim">
          Download Official Latest App. Don&apos;t get Scammed by Scam websites.
        </div>
      </div>

      {/* Categories */}
      <div className="no-scrollbar mt-4 flex gap-5 overflow-x-auto px-5">
        {categories.map((c, i) => (
          <button
            key={c.name}
            onClick={() => setActiveCat(i)}
            className="flex shrink-0 flex-col items-center gap-1.5"
          >
            <span className="relative">
              <span
                className={`grid h-[68px] w-[68px] place-items-center rounded-full border ${
                  activeCat === i ? "border-cyan" : "border-white/15"
                }`}
              >
                <CategoryIcon name={c.icon} className="h-9 w-9 text-text" />
              </span>
              <span className="absolute -right-1 -top-1 grid h-6 min-w-6 place-items-center rounded-full bg-live px-1 text-[11px] font-bold text-white">
                {c.count}
              </span>
            </span>
            <span className="text-[15px] text-text">{c.name}</span>
          </button>
        ))}
      </div>

      {/* Tabs */}
      <div className="no-scrollbar mt-4 flex gap-3 overflow-x-auto px-3 pb-1">
        {tabs.map((t, i) => (
          <button
            key={t.label}
            onClick={() => setActiveTab(i)}
            className={`flex shrink-0 items-center gap-2 rounded-2xl border px-6 py-3.5 text-[19px] font-semibold ${
              activeTab === i
                ? "border-cyan bg-cyan/10 text-text"
                : "border-border bg-surface/40 text-text-dim"
            }`}
          >
            {activeTab === i && <span className="text-cyan">✓</span>}
            {t.label} ({t.count})
          </button>
        ))}
      </div>

      {/* Match list */}
      <div className="no-scrollbar flex-1 space-y-4 overflow-y-auto px-3 pb-4 pt-3">
        {matches.map((m) => (
          <MatchCard key={m.id} match={m} onClick={() => onOpenPlayer(m)} />
        ))}
      </div>

      {/* Bottom nav */}
      <nav className="flex items-center justify-around border-t border-border bg-background px-4 py-3">
        <NavItem icon={<Home className="h-6 w-6" />} label="Home" active />
        <NavItem icon={<Grid2x2 className="h-6 w-6" />} label="Categories" />
        <NavItem icon={<PlaySquare className="h-6 w-6" />} label="Highlights" />
      </nav>
    </div>
  )
}

function NavItem({ icon, label, active }: { icon: React.ReactNode; label: string; active?: boolean }) {
  return (
    <button className={`flex flex-col items-center gap-1 ${active ? "text-cyan" : "text-text"}`}>
      {icon}
      <span className="text-[13px] font-medium">{label}</span>
    </button>
  )
}

function MatchCard({ match, onClick }: { match: Match; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="w-full rounded-2xl border border-border bg-surface/40 px-3 pb-4 pt-3 text-left"
    >
      <div className="mb-1 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="text-base">{match.leagueIcon}</span>
          <span className="truncate text-[17px] font-semibold text-text">{match.league}</span>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className="text-[17px] font-semibold text-cyan">{match.time}</span>
          {match.live && (
            <span className="flex items-center gap-1 rounded-full bg-live px-2.5 py-1 text-[13px] font-bold text-white">
              <span className="h-1.5 w-1.5 rounded-full bg-white" />
              LIVE
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 pt-1">
        <Flag code={match.homeFlag} size={64} />
        <div className="flex min-w-0 flex-1 items-center justify-center gap-2 text-center">
          <TeamName name={match.home} women={match.women} align="right" />
          <span className="shrink-0 text-[24px] font-bold text-text">VS</span>
          <TeamName name={match.away} women={match.women} align="left" />
        </div>
        <Flag code={match.awayFlag} size={64} />
      </div>
    </button>
  )
}

function TeamName({ name, women, align }: { name: string; women?: boolean; align: "left" | "right" }) {
  return (
    <div className={`min-w-0 flex-1 ${align === "right" ? "text-right" : "text-left"}`}>
      <div className="text-[21px] font-bold leading-tight text-text">{name}</div>
      {women && <div className="text-[21px] font-bold leading-tight text-text">Women</div>}
    </div>
  )
}
