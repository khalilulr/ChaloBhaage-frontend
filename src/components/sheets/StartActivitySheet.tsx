import React, { useEffect, useRef, useState } from "react";
import { BackHandler, Pressable, View } from "react-native";
import { useRouter } from "expo-router";
import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { MaterialIcons } from "@expo/vector-icons";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { MOCK_CURRENT_LEVEL } from "@/mocks";
import { ROUTES } from "@/navigation/routes";
import { useAppStore } from "@/stores/useAppStore";
import { COLORS, RADII, SPACING } from "@/theme/tokens";
import type { ActivityType } from "@/types/domain";
import { AppBottomSheet } from "./AppBottomSheet";
import { Button } from "../ui/Button";
import { TelemetryText } from "../ui/TelemetryText";

interface OptionCopy {
  infoLine: string;
  ctaLabel: string;
  route:
    typeof ROUTES.liveRunTracking | typeof ROUTES.liveWalkTracking | typeof ROUTES.liveTreadmill;
}

const OPTION_CONFIG: Record<ActivityType, OptionCopy> = {
  run: {
    infoLine: "Verified GPS run updates your Run Elo & levels.",
    ctaLabel: "Start Run",
    route: ROUTES.liveRunTracking,
  },
  walk: {
    infoLine: "Outdoor walk earns coins and updates Walk rank only.",
    ctaLabel: "Start Walk",
    route: ROUTES.liveWalkTracking,
  },
  treadmill: {
    infoLine: "Tracks steps and time automatically with flat coin rate.",
    ctaLabel: "Start Treadmill",
    route: ROUTES.liveTreadmill,
  },
};

/**
 * Shared "Start activity" bottom sheet matching home_dashboard/code.html.
 * Opened from either the Home "Start Run" quick-action card or the center Play tab button.
 */
export function StartActivitySheet() {
  const router = useRouter();
  const sheetRef = useRef<BottomSheetModal>(null);
  const { isGuest, guard } = useRequireAuth();
  const isStartSheetOpen = useAppStore((s) => s.isStartSheetOpen);
  const closeStartSheet = useAppStore((s) => s.closeStartSheet);

  const [selectedType, setSelectedType] = useState<ActivityType>("run");
  const wasPresentedRef = useRef(false);

  useEffect(() => {
    if (isStartSheetOpen) {
      wasPresentedRef.current = true;
      sheetRef.current?.present();
    } else if (wasPresentedRef.current) {
      wasPresentedRef.current = false;
      sheetRef.current?.dismiss();
    }
  }, [isStartSheetOpen]);

  const handleDismiss = () => {
    wasPresentedRef.current = false;
    setSelectedType("run");
    closeStartSheet();
  };

  useEffect(() => {
    if (!isStartSheetOpen) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      closeStartSheet();
      return true;
    });
    return () => sub.remove();
  }, [isStartSheetOpen, closeStartSheet]);

  const handleSelectType = (type: ActivityType) => {
    if (type === "walk") {
      guard("Walk (GPS) tracking", () => setSelectedType("walk"), {
        pathname: ROUTES.liveWalkTracking,
      });
      return;
    }
    if (type === "treadmill") {
      guard("Treadmill tracking", () => setSelectedType("treadmill"), {
        pathname: ROUTES.liveTreadmill,
      });
      return;
    }
    setSelectedType("run");
  };

  const handleLiveRacePress = () => {
    guard(
      "Live Race rooms",
      () => {
        closeStartSheet();
        router.push(ROUTES.raceArenaHub);
      },
      { pathname: ROUTES.raceArenaHub }
    );
  };

  const handleStartCta = () => {
    const active = OPTION_CONFIG[selectedType];
    if (selectedType !== "run") {
      guard(
        selectedType === "walk" ? "Walk (GPS) tracking" : "Treadmill tracking",
        () => {
          closeStartSheet();
          router.push(active.route);
        },
        { pathname: active.route }
      );
      return;
    }

    closeStartSheet();
    router.push(active.route);
  };

  const activeConfig = OPTION_CONFIG[selectedType];
  const showGpsChip = selectedType !== "treadmill";

  return (
    <AppBottomSheet sheetRef={sheetRef} title="Start activity" onDismiss={handleDismiss}>
      <View style={{ gap: SPACING.sm }}>
        {/* Run (GPS) — open to everyone including guests */}
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: selectedType === "run" }}
          onPress={() => handleSelectType("run")}
          style={{
            paddingVertical: SPACING.sm,
            paddingHorizontal: SPACING.gap,
            borderRadius: RADII.lg,
            backgroundColor: COLORS.surface,
            borderWidth: selectedType === "run" ? 2 : 1,
            borderColor: selectedType === "run" ? COLORS.primary : COLORS.borderSubtle,
            flexDirection: "row",
            alignItems: "center",
            gap: SPACING.gap,
            minHeight: 60,
          }}
        >
          <View
            style={{
              width: 44,
              height: 44,
              borderRadius: RADII.md,
              backgroundColor: COLORS.primary,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <MaterialIcons name="directions-run" size={24} color={COLORS.onPrimary} />
          </View>
          <View style={{ flex: 1 }}>
            <TelemetryText variant="headlineMd" color={COLORS.textPrimary}>
              Run (GPS)
            </TelemetryText>
            <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
              Counts for levels, rank and coins
            </TelemetryText>
          </View>
        </Pressable>

        {/* Walk (GPS) — gated for guests */}
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: selectedType === "walk" }}
          onPress={() => handleSelectType("walk")}
          style={{
            paddingVertical: SPACING.sm,
            paddingHorizontal: SPACING.gap,
            borderRadius: RADII.lg,
            backgroundColor: COLORS.surface,
            borderWidth: selectedType === "walk" ? 2 : 1,
            borderColor: selectedType === "walk" ? COLORS.primary : COLORS.borderSubtle,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: SPACING.gap,
            minHeight: 60,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.gap, flex: 1 }}>
            <View
              style={{
                width: 44,
                height: 44,
                borderRadius: RADII.md,
                backgroundColor: COLORS.elevated,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <MaterialIcons name="directions-walk" size={24} color={COLORS.electricCyan} />
            </View>
            <View style={{ flex: 1 }}>
              <TelemetryText variant="headlineMd" color={COLORS.textPrimary}>
                Walk (GPS)
              </TelemetryText>
              <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
                Earns coins. Does not clear levels. Walk rank only
              </TelemetryText>
            </View>
          </View>
          {isGuest ? <MaterialIcons name="lock" size={18} color={COLORS.textSecondary} /> : null}
        </Pressable>

        {/* Treadmill — gated for guests */}
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: selectedType === "treadmill" }}
          onPress={() => handleSelectType("treadmill")}
          style={{
            paddingVertical: SPACING.sm,
            paddingHorizontal: SPACING.gap,
            borderRadius: RADII.lg,
            backgroundColor: COLORS.surface,
            borderWidth: selectedType === "treadmill" ? 2 : 1,
            borderColor: selectedType === "treadmill" ? COLORS.primary : COLORS.borderSubtle,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: SPACING.gap,
            minHeight: 60,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.gap, flex: 1 }}>
            <View
              style={{
                width: 44,
                height: 44,
                borderRadius: RADII.md,
                backgroundColor: COLORS.elevated,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <MaterialIcons name="fitness-center" size={24} color={COLORS.pulseOrange} />
            </View>
            <View style={{ flex: 1 }}>
              <TelemetryText variant="headlineMd" color={COLORS.textPrimary}>
                Treadmill
              </TelemetryText>
              <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
                No GPS. Steps &amp; timer tracked. Flat coin rate
              </TelemetryText>
            </View>
          </View>
          {isGuest ? <MaterialIcons name="lock" size={18} color={COLORS.textSecondary} /> : null}
        </Pressable>

        {/* Live Race — gated for guests */}
        <Pressable
          accessibilityRole="button"
          onPress={handleLiveRacePress}
          style={{
            paddingVertical: SPACING.sm,
            paddingHorizontal: SPACING.gap,
            borderRadius: RADII.lg,
            backgroundColor: COLORS.surface,
            borderWidth: 1,
            borderColor: COLORS.borderSubtle,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: SPACING.gap,
            minHeight: 60,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.gap, flex: 1 }}>
            <View
              style={{
                width: 44,
                height: 44,
                borderRadius: RADII.md,
                backgroundColor: COLORS.elevated,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <MaterialIcons name="flag" size={24} color={COLORS.electricCyan} />
            </View>
            <View style={{ flex: 1 }}>
              <TelemetryText variant="headlineMd" color={COLORS.textPrimary}>
                Live Race
              </TelemetryText>
              <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
                Join or create a live multiplayer room
              </TelemetryText>
            </View>
          </View>
          <MaterialIcons
            name={isGuest ? "lock" : "chevron-right"}
            size={20}
            color={isGuest ? COLORS.textSecondary : COLORS.electricCyan}
          />
        </Pressable>
      </View>

      {/* Run-Only Level Goal Strip (signed-in shows Level 5 goal; guest shows local run note) */}
      {selectedType === "run" ? (
        <View
          style={{
            backgroundColor: COLORS.canvas,
            borderWidth: 1,
            borderColor: COLORS.borderSubtle,
            borderRadius: RADII.md,
            paddingHorizontal: SPACING.md,
            paddingVertical: SPACING.sm,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <TelemetryText
            variant="bodySm"
            color={isGuest ? COLORS.textSecondary : COLORS.primary}
            tabular
            style={{ fontWeight: "600", flex: 1 }}
          >
            {isGuest
              ? "Guest run: saved locally until you create an account"
              : `Level ${MOCK_CURRENT_LEVEL.level} goal: ${MOCK_CURRENT_LEVEL.distanceKm.toFixed(2)} km in ${MOCK_CURRENT_LEVEL.targetTimeLabel}`}
          </TelemetryText>
          <MaterialIcons
            name={isGuest ? "person-outline" : "emoji-events"}
            size={18}
            color={isGuest ? COLORS.textSecondary : COLORS.primary}
          />
        </View>
      ) : null}

      {/* Dynamic Info Line & GPS Signal Chip */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: SPACING.sm,
        }}
      >
        <TelemetryText variant="bodySm" color={COLORS.textSecondary} style={{ flex: 1 }}>
          {isGuest
            ? "Runs are stored on this device and can merge after signup."
            : activeConfig.infoLine}
        </TelemetryText>
        {showGpsChip ? (
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: SPACING.xs,
              paddingHorizontal: SPACING.sm,
              paddingVertical: SPACING.xs,
              borderRadius: RADII.full,
              backgroundColor: COLORS.surface,
              borderWidth: 1,
              borderColor: COLORS.success,
            }}
          >
            <View
              style={{
                width: 8,
                height: 8,
                borderRadius: RADII.full,
                backgroundColor: COLORS.success,
              }}
            />
            <TelemetryText variant="labelSm" color={COLORS.success}>
              GPS Good
            </TelemetryText>
          </View>
        ) : null}
      </View>

      {/* Primary Start CTA */}
      <Button
        variant="primary"
        fullWidth
        label={activeConfig.ctaLabel}
        onPress={handleStartCta}
        style={{ minHeight: 48 }}
      />
    </AppBottomSheet>
  );
}
