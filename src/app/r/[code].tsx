import React from "react";
import { Redirect, useLocalSearchParams } from "expo-router";
import { buildHref, ROUTES } from "@/navigation/routes";

export default function RaceInvitePathRedirect() {
  const params = useLocalSearchParams<{ code?: string }>();
  const code = typeof params.code === "string" ? params.code.trim() : undefined;
  return <Redirect href={buildHref(ROUTES.raceArenaHub, code ? { code } : undefined)} />;
}
