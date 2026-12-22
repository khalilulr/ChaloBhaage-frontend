import React, { useEffect } from "react";
import { Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialIcons } from "@expo/vector-icons";
import { TelemetryText } from "@/components";
import { useAppStore } from "@/stores/useAppStore";
import { COLORS, MIN_TOUCH_TARGET, RADII, SPACING } from "@/theme/tokens";
import { useStreakTimezoneSync } from "./useStreak";

export function StreakTimezoneNoticeHost() {
  useStreakTimezoneSync();

  const insets = useSafeAreaInsets();
  const notice = useAppStore((s) => s.streakTimezoneNotice);
  const setNotice = useAppStore((s) => s.setStreakTimezoneNotice);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => {
      setNotice(null);
    }, 7000);
    return () => clearTimeout(timer);
  }, [notice, setNotice]);

  if (!notice) {
    return null;
  }

  return (
    <View
      pointerEvents="box-none"
      style={{
        position: "absolute",
        top: insets.top + SPACING.sm,
        left: SPACING.md,
        right: SPACING.md,
        zIndex: 50,
      }}
    >
      <Pressable
        onPress={() => setNotice(null)}
        accessibilityRole="button"
        accessibilityLabel={`${notice}, dismiss`}
        style={{
          minHeight: MIN_TOUCH_TARGET,
          backgroundColor: COLORS.elevated,
          borderWidth: 1,
          borderColor: COLORS.electricCyan,
          borderRadius: RADII.md,
          paddingHorizontal: SPACING.md,
          paddingVertical: SPACING.sm,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: SPACING.sm,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm, flex: 1 }}>
          <MaterialIcons name="schedule" size={18} color={COLORS.electricCyan} />
          <TelemetryText
            style={{
              fontFamily: "PlusJakartaSans_600SemiBold",
              fontSize: 13,
              color: COLORS.textPrimary,
              flex: 1,
            }}
          >
            {notice}
          </TelemetryText>
        </View>
        <MaterialIcons name="close" size={18} color={COLORS.textSecondary} />
      </Pressable>
    </View>
  );
}
