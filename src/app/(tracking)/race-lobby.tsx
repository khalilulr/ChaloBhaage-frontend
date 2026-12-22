import React from "react";
import { useLocalSearchParams } from "expo-router";
import { LobbyScreen } from "@/features/race/LobbyScreen";

export default function RaceLobbyRoute() {
  const params = useLocalSearchParams<{ roomId?: string; dataset?: string }>();
  const key = params.roomId ?? params.dataset ?? "active";
  return <LobbyScreen key={key} />;
}
