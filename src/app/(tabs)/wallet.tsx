import React from "react";
import { useLocalSearchParams } from "expo-router";
import { StubScreen } from "@/components/layout/StubScreen";

export default function WalletStubScreen() {
  const params = useLocalSearchParams<{ tab?: string; item?: string; from?: string }>();
  const summary = Object.keys(params).length > 0 ? JSON.stringify(params) : undefined;
  return <StubScreen routeKey="wallet" paramsSummary={summary} />;
}
