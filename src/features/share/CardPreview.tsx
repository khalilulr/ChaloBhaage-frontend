import React from "react";
import { View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { TelemetryText } from "@/components";
import { COLORS, FONT_FAMILIES, RADII, SPACING } from "@/theme/tokens";
import { RouteLine } from "./RouteLine";
import { formatShareCardDateLocale } from "./shareLogic";
import type { ShareCardKind, ShareCardOptions, ShareEligibilityPreview, ShareTheme } from "./types";

export interface CardPreviewProps {
  preview: ShareEligibilityPreview;
  theme: ShareTheme | null;
  options: ShareCardOptions;
  cardType: ShareCardKind;
  isExistingCard?: boolean;
}

const DEFAULT_THEME_COLORS = {
  background: "#F1EDE4",
  surface: "#E4DED1",
  border: "#D5CEC0",
  text: "#111622",
  mutedText: "#5B6475",
  accent: "#111622",
  routeStroke: "#111622",
};

export function CardPreview({
  preview,
  theme,
  options,
  cardType,
  isExistingCard = false,
}: CardPreviewProps) {
  const colors = theme?.colors ?? DEFAULT_THEME_COLORS;
  const formattedDate = formatShareCardDateLocale(preview.date);
  const isRace = cardType.trim().toLowerCase() === "race";

  return (
    <View style={{ alignItems: "center", paddingVertical: SPACING.xs }}>
      <View
        accessible
        accessibilityLabel={`Share card preview for ${preview.title}, ${preview.distanceLabel}`}
        style={{
          width: "100%",
          maxWidth: 240,
          aspectRatio: 4 / 5,
          backgroundColor: colors.background,
          borderRadius: RADII.lg,
          borderWidth: 1,
          borderColor: colors.border,
          padding: SPACING.md,
          justifyContent: "space-between",
        }}
      >
        <View>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 6,
            }}
          >
            <TelemetryText
              variant="labelSm"
              color={colors.text}
              style={{
                fontFamily: FONT_FAMILIES.headlineBold,
                fontSize: 13,
                letterSpacing: 1.4,
              }}
            >
              CHALOBHAAGE
            </TelemetryText>
            {isExistingCard ? (
              <View
                style={{
                  backgroundColor: colors.surface,
                  borderRadius: RADII.full,
                  paddingHorizontal: 8,
                  paddingVertical: 2,
                }}
              >
                <TelemetryText variant="bodySm" color={colors.text} style={{ fontSize: 13 }}>
                  Existing
                </TelemetryText>
              </View>
            ) : null}
          </View>
          <TelemetryText
            variant="bodySm"
            color={colors.mutedText}
            numberOfLines={1}
            style={{ fontSize: 13, marginTop: 2 }}
          >
            {formattedDate}
          </TelemetryText>
        </View>

        <View
          style={{
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
            marginVertical: SPACING.xs,
          }}
        >
          {options.route ? (
            <RouteLine
              points={preview.routePreview.points}
              strokeColor={colors.routeStroke}
              width={196}
              height={112}
              strokeWidth={3}
              showDots
              accessibilityLabel="Private route silhouette"
            />
          ) : (
            <View
              style={{
                height: 112,
                width: 196,
                borderRadius: RADII.md,
                borderWidth: 1,
                borderStyle: "dashed",
                borderColor: colors.border,
                alignItems: "center",
                justifyContent: "center",
                paddingHorizontal: SPACING.sm,
              }}
            >
              <MaterialIcons name="visibility-off" size={20} color={colors.mutedText} />
              <TelemetryText
                variant="bodySm"
                color={colors.mutedText}
                style={{ fontSize: 13, marginTop: 4 }}
              >
                Route hidden
              </TelemetryText>
            </View>
          )}
        </View>

        <View style={{ gap: 6 }}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "baseline",
              justifyContent: "space-between",
              gap: SPACING.xs,
            }}
          >
            <TelemetryText
              variant="displayStat"
              color={colors.text}
              style={{ fontSize: 32, lineHeight: 34 }}
            >
              {preview.distanceLabel}
            </TelemetryText>

            {options.podium && isRace && preview.podiumLabel ? (
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 4,
                  backgroundColor: colors.surface,
                  borderRadius: RADII.full,
                  paddingHorizontal: 8,
                  paddingVertical: 3,
                }}
              >
                <MaterialIcons name="emoji-events" size={14} color={colors.accent} />
                <TelemetryText
                  variant="bodySm"
                  color={colors.text}
                  style={{ fontFamily: FONT_FAMILIES.headlineBold, fontSize: 13 }}
                >
                  {preview.podiumLabel}
                </TelemetryText>
              </View>
            ) : null}
          </View>

          <TelemetryText
            variant="bodyMd"
            color={colors.text}
            numberOfLines={1}
            style={{ fontFamily: FONT_FAMILIES.headlineBold, fontSize: 14 }}
          >
            {preview.title}
          </TelemetryText>

          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {options.pace && preview.paceLabel ? (
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 4,
                  backgroundColor: colors.surface,
                  borderRadius: RADII.sm,
                  paddingHorizontal: 8,
                  paddingVertical: 3,
                }}
              >
                <MaterialIcons name="speed" size={14} color={colors.mutedText} />
                <TelemetryText variant="bodySm" color={colors.text} style={{ fontSize: 13 }}>
                  {preview.paceLabel}
                </TelemetryText>
              </View>
            ) : null}

            {options.coins && preview.coinsLabel ? (
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 4,
                  backgroundColor: colors.surface,
                  borderRadius: RADII.sm,
                  paddingHorizontal: 8,
                  paddingVertical: 3,
                }}
              >
                <MaterialIcons name="monetization-on" size={14} color={colors.accent} />
                <TelemetryText variant="bodySm" color={colors.text} style={{ fontSize: 13 }}>
                  {preview.coinsLabel}
                </TelemetryText>
              </View>
            ) : null}
          </View>
        </View>
      </View>

      <TelemetryText
        variant="bodySm"
        color={COLORS.textSecondary}
        style={{ fontSize: 13, marginTop: SPACING.xs }}
      >
        Start & finish trimmed automatically for privacy
      </TelemetryText>
    </View>
  );
}
