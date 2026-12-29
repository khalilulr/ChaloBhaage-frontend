import React from "react";
import { Redirect, useLocalSearchParams } from "expo-router";
import { buildHref, ROUTES } from "@/navigation/routes";

export default function RaceResultsDeepLinkRedirect() {
  const params = useLocalSearchParams<{ room_id?: string; roomId?: string }>();
  const rawId = typeof params.room_id === "string" ? params.room_id : params.roomId;
  const roomId = typeof rawId === "string" ? rawId.trim() : undefined;

  return (
    <Redirect
      href={buildHref(ROUTES.raceResultsPodium, roomId ? { room_id: roomId } : undefined)}
    />
  );
}
