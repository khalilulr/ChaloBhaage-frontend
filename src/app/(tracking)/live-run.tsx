import React from "react";
import { useRouter } from "expo-router";
import { Button } from "@/components";
import { StubScreen } from "@/components/layout/StubScreen";
import { ROUTES } from "@/navigation/routes";
import { useAppStore } from "@/stores/useAppStore";

export default function Screen() {
  const router = useRouter();
  const isGuestMode = useAppStore((s) => s.isGuestMode);
  const recordGuestRun = useAppStore((s) => s.recordGuestRun);

  const handleLogSampleGuestRun = () => {
    const id = `guest-${Date.now()}`;
    recordGuestRun(
      {
        id,
        month: "DECEMBER 2026",
        type: "run",
        title: "Guest GPS Run",
        dateLabel: "Just now",
        distanceKm: 3.45,
        durationMin: 18,
        paceLabel: "5:13 /km",
        status: "Verified",
        coinsLabel: "+25",
        isThisWeek: true,
      },
      25,
      10
    );
    router.replace(ROUTES.homeDashboard);
  };

  return (
    <StubScreen routeKey="liveRunTracking">
      {isGuestMode ? (
        <Button
          variant="primary"
          fullWidth
          label="Save Sample Guest Run (Test guestData)"
          onPress={handleLogSampleGuestRun}
        />
      ) : null}
    </StubScreen>
  );
}
