import React from "react";
import { View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { TelemetryText } from "@/components";
import { COLORS, RADII, SPACING } from "@/theme/tokens";
import { getModeNoticePresentation } from "./raceLogic";
import type { RoomLiveMode, RoomModeNotice } from "./types";

export interface ModeBannerProps {
  modeNotice: RoomModeNotice;
  livePositionsMode: RoomLiveMode;
}

export function ModeBanner({ modeNotice, livePositionsMode }: ModeBannerProps) {
  const presentation = getModeNoticePresentation(modeNotice, livePositionsMode);

  return (
    <View
      accessibilityRole="text"
      accessibilityLabel={`${presentation.title}: ${presentation.text}`}
      style={{
        flexDirection: "row",
        alignItems: "flex-start",
        gap: SPACING.sm,
        padding: SPACING.md,
        borderRadius: RADII.lg,
        backgroundColor: COLORS.surface,
        borderWidth: 1,
        borderColor: presentation.accentHex,
      }}
    >
      <MaterialIcons name={presentation.iconName} size={20} color={presentation.accentHex} />
      <View style={{ flex: 1, gap: 2 }}>
        <TelemetryText
          style={{
            fontFamily: "PlusJakartaSans_700Bold",
            fontSize: 13,
            color: presentation.accentHex,
          }}
        >
          {presentation.title}
        </TelemetryText>
        <TelemetryText
          style={{
            fontFamily: "PlusJakartaSans_500Medium",
            fontSize: 13,
            lineHeight: 19,
            color: COLORS.textSecondary,
          }}
        >
          {presentation.text}
        </TelemetryText>
      </View>
    </View>
  );
}
