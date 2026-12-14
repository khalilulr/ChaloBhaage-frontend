import React from "react";
import { useLocalSearchParams } from "expo-router";
import { StubScreen } from "@/components/layout/StubScreen";

export default function Screen() {
  const params = useLocalSearchParams<{ type?: string }>();
  const summary = JSON.stringify(params);
  return (
    <StubScreen routeKey="createShareCard" paramsSummary={summary === "{}" ? undefined : summary} />
  );
}
