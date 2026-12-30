import React from "react";
import { Redirect, useLocalSearchParams } from "expo-router";
import { buildHref, ROUTES } from "@/navigation/routes";

export default function RaceResultsDeepLinkRedirect() {
  const params = useLocalSearchParams<{ room_id?: string; roomId?: string; dataset?: string }>();
  const rawId = typeof params.room_id === "string" ? params.room_id : params.roomId;
  const roomId = typeof rawId === "string" ? rawId.trim() : undefined;
  const dataset = typeof params.dataset === "string" ? params.dataset.trim() : undefined;

  const targetParams: Record<string, string> = {};
  if (roomId) targetParams.room_id = roomId;
  if (dataset) targetParams.dataset = dataset;

  return (
    <Redirect
      href={buildHref(
        ROUTES.raceResultsPodium,
        Object.keys(targetParams).length > 0 ? targetParams : undefined
      )}
    />
  );
}
