import React from "react";
import { useLocalSearchParams } from "expo-router";
import { StubScreen } from "@/components/layout/StubScreen";

export default function Screen() {
  const params = useLocalSearchParams<{ type?: string; from?: string; status?: string }>();
  const summary = JSON.stringify(params);
  return (
    <StubScreen
      routeKey="activityDetailSplits"
      paramsSummary={summary === "{}" ? undefined : summary}
    />
  );
}
