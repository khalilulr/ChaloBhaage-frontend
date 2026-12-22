import React from "react";
import { Pressable, View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { Card, TelemetryText } from "@/components";
import { COLORS, FONT_FAMILIES, RADII, SPACING } from "@/theme/tokens";
import { isThemeOwnedByServer } from "./shareLogic";
import type { ShareTheme } from "./types";

export interface ThemePickerProps {
  themes: ShareTheme[];
  selectedThemeId: string;
  ownedShopItemIds: ReadonlySet<string>;
  disabled?: boolean;
  onSelectTheme: (themeId: string) => void;
}

export function ThemePicker({
  themes,
  selectedThemeId,
  ownedShopItemIds,
  disabled = false,
  onSelectTheme,
}: ThemePickerProps) {
  if (themes.length === 0) {
    return null;
  }

  return (
    <Card variant="surface" padding={SPACING.md}>
      <TelemetryText
        variant="bodyMd"
        color={COLORS.textPrimary}
        style={{ fontFamily: FONT_FAMILIES.headlineBold, fontSize: 15 }}
      >
        Theme
      </TelemetryText>
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          gap: SPACING.sm,
          marginTop: SPACING.sm,
        }}
      >
        {themes.map((theme) => {
          const isSelected = theme.id === selectedThemeId;
          const isOwned = isThemeOwnedByServer(theme, ownedShopItemIds);

          return (
            <Pressable
              key={theme.id}
              disabled={disabled}
              accessibilityRole="button"
              accessibilityLabel={`${theme.name} theme${isOwned ? "" : ", locked"}`}
              accessibilityState={{ selected: isSelected, disabled }}
              onPress={() => onSelectTheme(theme.id)}
              style={{
                minHeight: 54,
                minWidth: 100,
                flexGrow: 1,
                backgroundColor: COLORS.elevated,
                borderRadius: RADII.md,
                borderWidth: isSelected ? 2 : 1,
                borderColor: isSelected ? COLORS.primary : COLORS.borderSubtle,
                paddingHorizontal: SPACING.sm,
                paddingVertical: SPACING.xs,
                flexDirection: "row",
                alignItems: "center",
                gap: SPACING.xs,
                opacity: disabled ? 0.6 : 1,
              }}
            >
              <View
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: RADII.full,
                  backgroundColor: theme.colors.background,
                  borderWidth: 2,
                  borderColor: theme.colors.accent,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {isSelected ? (
                  <MaterialIcons name="check" size={14} color={theme.colors.accent} />
                ) : null}
              </View>

              <View style={{ flex: 1 }}>
                <TelemetryText
                  variant="bodyMd"
                  color={COLORS.textPrimary}
                  numberOfLines={1}
                  style={{ fontFamily: FONT_FAMILIES.headlineBold, fontSize: 14 }}
                >
                  {theme.name}
                </TelemetryText>
                {!isOwned ? (
                  <View
                    style={{ flexDirection: "row", alignItems: "center", gap: 3, marginTop: 1 }}
                  >
                    <MaterialIcons name="lock" size={12} color={COLORS.royalGold} />
                    <TelemetryText
                      variant="bodySm"
                      color={COLORS.royalGold}
                      style={{ fontSize: 13 }}
                    >
                      {theme.price !== null ? `${theme.price} coins` : "Locked"}
                    </TelemetryText>
                  </View>
                ) : (
                  <TelemetryText
                    variant="bodySm"
                    color={COLORS.textSecondary}
                    style={{ fontSize: 13 }}
                  >
                    Unlocked
                  </TelemetryText>
                )}
              </View>
            </Pressable>
          );
        })}
      </View>
    </Card>
  );
}
