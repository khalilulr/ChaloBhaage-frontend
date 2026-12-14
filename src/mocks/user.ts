import type { UserProfile } from "@/types/domain";

export const MOCK_USER: UserProfile = {
  id: "u-aarav",
  name: "Aarav Sharma",
  initials: "AS",
  tierLabel: "Gold I",
  level: 5,
  eloRun: 1420,
  eloWalk: 1180,
  coins: 850,
  heldCoins: 40,
  streakDays: 12,
  isPro: true,
  totalKm: 142.8,
  bestPace: "4:48",
  raceWins: 4,
};

export const MOCK_GUEST_SUMMARY = {
  runs: 3,
  coins: 125,
  heldCoins: 40,
};
