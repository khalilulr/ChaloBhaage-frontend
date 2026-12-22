import React from "react";
import { useLocalSearchParams } from "expo-router";
import { StubScreen } from "@/components/layout/StubScreen";

export default function Screen() {
  const params = useLocalSearchParams<{
    roomId?: string;
    code?: string;
    liveMode?: string;
  }>();
  const summary = JSON.stringify(params);
  return (
    <StubScreen
      routeKey="liveMultiplayerRace"
      paramsSummary={summary === "{}" ? undefined : summary}
    />
  );
}
