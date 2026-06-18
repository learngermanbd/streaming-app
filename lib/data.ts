export type Match = {
  id: string
  league: string
  leagueIcon: string
  sport: string
  time: string
  live: boolean
  home: string
  away: string
  homeFlag: string
  awayFlag: string
  women?: boolean
}

// flag codes map to flagcdn.com
export const matches: Match[] = [
  {
    id: "1",
    league: "Cricket II Afghanistan in India 2026",
    leagueIcon: "🏏",
    sport: "Cricket",
    time: "10:14:29",
    live: true,
    home: "India",
    away: "Afghanistan",
    homeFlag: "in",
    awayFlag: "af",
  },
  {
    id: "2",
    league: "Thorpe Trophy 2026",
    leagueIcon: "🏆",
    sport: "Cricket",
    time: "08:14:29",
    live: true,
    home: "England",
    away: "New Zealand",
    homeFlag: "gb-eng",
    awayFlag: "nz",
  },
  {
    id: "3",
    league: "T20 World Cup, 2026",
    leagueIcon: "🏏",
    sport: "Cricket",
    time: "04:44:29",
    live: true,
    home: "India",
    away: "Netherlands",
    homeFlag: "in",
    awayFlag: "nl",
    women: true,
  },
  {
    id: "4",
    league: "T20 World Cup, 2026",
    leagueIcon: "🏏",
    sport: "Cricket",
    time: "00:44:29",
    live: true,
    home: "South Africa",
    away: "Pakistan",
    homeFlag: "za",
    awayFlag: "pk",
    women: true,
  },
  {
    id: "5",
    league: "World Cup 2026 - Round 1",
    leagueIcon: "🏆",
    sport: "Football",
    time: "01:14:29",
    live: true,
    home: "Portugal",
    away: "DR Congo",
    homeFlag: "pt",
    awayFlag: "cd",
  },
]

export const categories = [
  { name: "All", count: 27, icon: "all" },
  { name: "Cricket", count: 6, icon: "cricket" },
  { name: "Football", count: 18, icon: "football" },
  { name: "Motorsports", count: 2, icon: "motorsport" },
]

export const channels = [
  "RTB GO",
  "M6 FRANCE",
  "PTV Sports",
  "FAST",
  "WC TV",
  "FOX",
  "TSN 1",
  "Bein Arabic",
  "DAZN",
]
