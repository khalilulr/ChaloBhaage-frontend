import type { RaceRoomSummary } from "@/types/domain";

export const MOCK_RECENT_RACES: RaceRoomSummary[] = [
  {
    code: "CHALO8K9",
    title: "5.0 KM Race",
    dateLabel: "Dec 10",
    placementLabel: "#2 of 4",
    slots: 6,
    joinedCount: 3,
    hostName: "Aarav",
  },
  {
    code: "CHALO20M",
    title: "20 Min Timed",
    dateLabel: "Dec 07",
    placementLabel: "#1 of 6",
    slots: 6,
    joinedCount: 6,
    hostName: "Riya",
  },
  {
    code: "CHALO3KM",
    title: "3.0 KM Sprint",
    dateLabel: "Dec 03",
    placementLabel: "#3 of 5",
    slots: 5,
    joinedCount: 5,
    hostName: "Kabir",
  },
];
