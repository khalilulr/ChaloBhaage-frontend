import React from "react";
import { Pressable, View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { Card, TelemetryText } from "@/components";
import { COLORS, FONT_FAMILIES, RADII, SPACING } from "@/theme/tokens";
import type { ShareCardKind, ShareCardOptions } from "./types";

export interface OptionTogglesProps {
  availableToggles: ShareCardOptions;
  options: ShareCardOptions;
  cardType: ShareCardKind;
  disabled?: boolean;
  onToggle: (key: keyof ShareCardOptions) => void;
}

interface ToggleRowSpec {
  key: keyof ShareCardOptions;
  label: string;
  description: string;
  icon: "route" | "speed" | "monetization-on" | "emoji-events";
}

const TOGGLE_SPECS: ToggleRowSpec[] = [
  {
    key: "route",
    label: "Route silhouette",
    description: "Privacy-trimmed route line without coordinates",
    icon: "route",
  },
  {
    key: "pace",
    label: "Average pace",
    description: "Display your pace on the card",
    icon: "speed",
  },
  {
    key: "coins",
    label: "Coins earned",
    description: "Include verified coins earned",
    icon: "monetization-on",
  },
  {
    key: "podium",
    label: "Race position",
    description: "Show your finishing position only",
    icon: "emoji-events",
  },
];

export function OptionToggles({
  availableToggles,
  options,
  cardType,
  disabled = false,
  onToggle,
}: OptionTogglesProps) {
  const isRace = cardType.trim().toLowerCase() === "race";
  const visibleSpecs = TOGGLE_SPECS.filter((spec) => {
    if (!availableToggles[spec.key]) return false;
    if (spec.key === "podium" && !isRace) return false;
    return true;
  });

  if (visibleSpecs.length === 0) {
    return null;
  }

  return (
    <Card variant="surface" padding={SPACING.md}>
      <TelemetryText
        variant="bodyMd"
        color={COLORS.textPrimary}
        style={{ fontFamily: FONT_FAMILIES.headlineBold, fontSize: 15 }}
      >
        Card details
      </TelemetryText>
      <View style={{ marginTop: SPACING.xs, gap: 4 }}>
        {visibleSpecs.map((spec, index) => {
          const checked = options[spec.key];
          return (
            <Pressable
              key={spec.key}
              disabled={disabled}
              accessibilityRole="switch"
              accessibilityLabel={spec.label}
              accessibilityState={{ checked, disabled }}
              onPress={() => onToggle(spec.key)}
              style={{
                minHeight: 48,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                gap: SPACING.sm,
                paddingVertical: SPACING.xs,
                borderTopWidth: index === 0 ? 0 : 1,
                borderTopColor: COLORS.borderSubtle,
                opacity: disabled ? 0.55 : 1,
              }}
            >
              <View
                style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm, flex: 1 }}
              >
                <View
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: RADII.sm,
                    backgroundColor: COLORS.elevated,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <MaterialIcons name={spec.icon} size={18} color={COLORS.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <TelemetryText
                    variant="bodyMd"
                    color={COLORS.textPrimary}
                    style={{ fontFamily: FONT_FAMILIES.headlineBold, fontSize: 14 }}
                  >
                    {spec.label}
                  </TelemetryText>
                  <TelemetryText
                    variant="bodySm"
                    color={COLORS.textSecondary}
                    style={{ fontSize: 13 }}
                  >
                    {spec.description}
                  </TelemetryText>
                </View>
              </View>

              <View
                style={{
                  width: 46,
                  height: 28,
                  borderRadius: RADII.full,
                  backgroundColor: checked ? COLORS.primary : COLORS.elevated,
                  borderWidth: 1,
                  borderColor: checked ? COLORS.primary : COLORS.borderSubtle,
                  paddingHorizontal: 3,
                  justifyContent: "center",
                  alignItems: checked ? "flex-end" : "flex-start",
                }}
              >
                <View
                  style={{
                    width: 20,
                    height: 20,
                    borderRadius: RADII.full,
                    backgroundColor: checked ? COLORS.canvas : COLORS.textSecondary,
                  }}
                />
              </View>
            </Pressable>
          );
        })}
      </View>
    </Card>
  );
}
