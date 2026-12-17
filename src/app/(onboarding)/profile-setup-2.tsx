import React, { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import { MaterialIcons } from "@expo/vector-icons";
import { Button, Card, ScreenContainer, TelemetryText } from "@/components";
import { ROUTES } from "@/navigation/routes";
import { authService } from "@/services/auth";
import { useAppStore } from "@/stores/useAppStore";
import { COLORS, FONT_FAMILIES, RADII, SPACING } from "@/theme/tokens";

const MIN_CM = 130;
const MAX_CM = 220;

function formatFtIn(cm: number): string {
  const totalInches = Math.round(cm / 2.54);
  const feet = Math.floor(totalInches / 12);
  const inches = totalInches % 12;
  return `${feet}' ${inches}"`;
}

export default function ProfileSetupStep2Screen() {
  const router = useRouter();
  const storedHeight = useAppStore((s) => s.heightCm);
  const storedUnit = useAppStore((s) => s.heightUnit);
  const storedBirthYear = useAppStore((s) => s.birthYear);
  const setHeightProfile = useAppStore((s) => s.setHeightProfile);

  const [unit, setUnit] = useState<"cm" | "ft">(storedUnit);
  const [heightCm, setHeightCm] = useState<number>(storedHeight ?? 174);
  const [heightSkipped, setHeightSkipped] = useState<boolean>(storedHeight === null);
  const [birthYear, setBirthYear] = useState(storedBirthYear);
  const [birthFocused, setBirthFocused] = useState(false);

  const [trackWidth, setTrackWidth] = useState(280);

  const updateHeightFromX = (locationX: number) => {
    if (heightSkipped) return;
    const width = Math.max(1, trackWidth);
    const ratio = Math.max(0, Math.min(1, locationX / width));
    const nextCm = Math.round(MIN_CM + ratio * (MAX_CM - MIN_CM));
    setHeightCm(nextCm);
  };

  const progressRatio = (heightCm - MIN_CM) / (MAX_CM - MIN_CM);

  const handleContinue = () => {
    const trimmedBirth = birthYear.trim();
    const parsedYear = Number.parseInt(trimmedBirth, 10);
    const nextHeight = heightSkipped ? null : heightCm;
    setHeightProfile({
      heightCm: nextHeight,
      heightUnit: unit,
      birthYear: trimmedBirth,
    });
    void authService.updateProfile({
      height_cm: nextHeight,
      height_unit: unit,
      birth_year: Number.isFinite(parsedYear) && parsedYear > 1900 ? parsedYear : null,
    });
    router.push(ROUTES.permissionsLocation);
  };

  const ticks = Array.from({ length: 21 }, (_, idx) => idx);

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1, backgroundColor: COLORS.canvas }}
    >
      <ScreenContainer
        showOfflineBanner={false}
        contentContainerStyle={{ justifyContent: "space-between", gap: SPACING.lg }}
      >
        <View style={{ gap: SPACING.md }}>
          {/* Top Progress Header */}
          <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm }}>
            <Button
              variant="icon"
              accessibilityLabel="Back to Step 1"
              onPress={() => router.back()}
              leftIcon={<MaterialIcons name="arrow-back" size={20} color={COLORS.onElevated} />}
            />
            <View style={{ flex: 1, gap: SPACING.xs }}>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <TelemetryText variant="labelSm" color={COLORS.primary} uppercase>
                  STEP 2 OF 2
                </TelemetryText>
                <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
                  HEIGHT &amp; AGE
                </TelemetryText>
              </View>
              <View
                accessibilityRole="progressbar"
                style={{
                  width: "100%",
                  height: 6,
                  borderRadius: RADII.full,
                  backgroundColor: COLORS.elevated,
                  overflow: "hidden",
                }}
              >
                <View
                  style={{
                    width: "100%",
                    height: "100%",
                    borderRadius: RADII.full,
                    backgroundColor: COLORS.primary,
                  }}
                />
              </View>
            </View>
          </View>

          {/* Title */}
          <View style={{ gap: SPACING.xs }}>
            <TelemetryText variant="headlineLg" color={COLORS.textPrimary}>
              Height &amp; birth year
            </TelemetryText>
            <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
              Used to estimate step length for treadmill distance
            </TelemetryText>
          </View>

          {/* Height Picker Card */}
          <Card variant="surface" style={{ gap: SPACING.md }}>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
                HEIGHT
              </TelemetryText>

              {/* cm / ft+in Segmented Toggle */}
              <View
                style={{
                  flexDirection: "row",
                  backgroundColor: COLORS.canvas,
                  borderWidth: 1,
                  borderColor: COLORS.borderSubtle,
                  borderRadius: RADII.md,
                  padding: 4,
                  gap: 4,
                }}
              >
                {(["cm", "ft"] as const).map((u) => {
                  const selected = unit === u;
                  return (
                    <Pressable
                      key={u}
                      accessibilityRole="tab"
                      accessibilityState={{ selected }}
                      onPress={() => setUnit(u)}
                      style={{
                        minHeight: 36,
                        paddingHorizontal: 12,
                        borderRadius: RADII.sm,
                        backgroundColor: selected ? COLORS.elevated : "transparent",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <TelemetryText
                        variant="labelSm"
                        color={selected ? COLORS.primary : COLORS.textSecondary}
                        uppercase
                      >
                        {u === "cm" ? "cm" : "ft+in"}
                      </TelemetryText>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Big Readout */}
            <View style={{ alignItems: "center" }}>
              <TelemetryText
                variant="displayHero"
                color={heightSkipped ? COLORS.textSecondary : COLORS.primary}
                tabular
              >
                {heightSkipped
                  ? "Skipped"
                  : unit === "cm"
                    ? `${heightCm} cm`
                    : formatFtIn(heightCm)}
              </TelemetryText>
            </View>

            {/* Ruler-Style Picker */}
            <View
              style={{
                backgroundColor: COLORS.canvas,
                borderWidth: 1,
                borderColor: COLORS.borderSubtle,
                borderRadius: RADII.md,
                padding: SPACING.md,
                gap: SPACING.sm,
                opacity: heightSkipped ? 0.4 : 1,
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "flex-end",
                  justifyContent: "space-between",
                  height: 40,
                }}
              >
                {ticks.map((idx) => {
                  const isCenter = idx === 10;
                  const isMajor = idx % 5 === 0;
                  return (
                    <View
                      key={idx}
                      style={{
                        width: 2,
                        height: isCenter ? 32 : isMajor ? 24 : 12,
                        backgroundColor: isCenter
                          ? COLORS.primary
                          : isMajor
                            ? COLORS.textSecondary
                            : COLORS.borderSubtle,
                      }}
                    />
                  );
                })}
              </View>

              {/* Draggable Track + Stepper Controls */}
              <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm }}>
                <Pressable
                  disabled={heightSkipped}
                  accessibilityRole="button"
                  accessibilityLabel="Decrease height"
                  onPress={() => setHeightCm((h) => Math.max(MIN_CM, h - 1))}
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: RADII.full,
                    backgroundColor: COLORS.elevated,
                    borderWidth: 1,
                    borderColor: COLORS.borderSubtle,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <MaterialIcons name="remove" size={18} color={COLORS.textPrimary} />
                </Pressable>

                <View
                  onStartShouldSetResponder={() => !heightSkipped}
                  onMoveShouldSetResponder={() => !heightSkipped}
                  onResponderGrant={(e) => updateHeightFromX(e.nativeEvent.locationX)}
                  onResponderMove={(e) => updateHeightFromX(e.nativeEvent.locationX)}
                  onLayout={(e) => {
                    setTrackWidth(e.nativeEvent.layout.width);
                  }}
                  style={{
                    flex: 1,
                    height: 36,
                    justifyContent: "center",
                  }}
                >
                  <View
                    style={{
                      height: 6,
                      borderRadius: RADII.full,
                      backgroundColor: COLORS.elevated,
                      overflow: "hidden",
                    }}
                  >
                    <View
                      style={{
                        width: `${progressRatio * 100}%`,
                        height: "100%",
                        backgroundColor: COLORS.primary,
                      }}
                    />
                  </View>
                  <View
                    style={{
                      position: "absolute",
                      left: `${progressRatio * 100}%`,
                      marginLeft: -12,
                      width: 24,
                      height: 24,
                      borderRadius: RADII.full,
                      backgroundColor: COLORS.primary,
                      borderWidth: 3,
                      borderColor: COLORS.canvas,
                    }}
                  />
                </View>

                <Pressable
                  disabled={heightSkipped}
                  accessibilityRole="button"
                  accessibilityLabel="Increase height"
                  onPress={() => setHeightCm((h) => Math.min(MAX_CM, h + 1))}
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: RADII.full,
                    backgroundColor: COLORS.elevated,
                    borderWidth: 1,
                    borderColor: COLORS.borderSubtle,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <MaterialIcons name="add" size={18} color={COLORS.textPrimary} />
                </Pressable>
              </View>

              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                }}
              >
                <TelemetryText variant="labelSm" color={COLORS.textSecondary} tabular>
                  {unit === "cm" ? "130 cm" : "4' 3\""}
                </TelemetryText>
                <TelemetryText variant="labelSm" color={COLORS.textSecondary} tabular>
                  {unit === "cm" ? "175 cm" : "5' 9\""}
                </TelemetryText>
                <TelemetryText variant="labelSm" color={COLORS.textSecondary} tabular>
                  {unit === "cm" ? "220 cm" : "7' 3\""}
                </TelemetryText>
              </View>
            </View>

            {/* Skip Height Toggle */}
            <View
              style={{
                borderTopWidth: 1,
                borderTopColor: COLORS.borderSubtle,
                paddingTop: SPACING.sm,
                gap: SPACING.xs,
              }}
            >
              <Button
                variant="secondary"
                fullWidth
                label={heightSkipped ? "Set height instead" : "Skip height"}
                onPress={() => setHeightSkipped((prev) => !prev)}
              />
              <TelemetryText
                variant="bodySm"
                color={heightSkipped ? COLORS.warning : COLORS.textSecondary}
                style={{ textAlign: "center" }}
              >
                If skipped, treadmill distance will need console entry.
              </TelemetryText>
            </View>
          </Card>

          {/* Optional Birth Year */}
          <View style={{ gap: SPACING.xs }}>
            <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
              Birth year (optional)
            </TelemetryText>
            <TextInput
              value={birthYear}
              onChangeText={(t) => setBirthYear(t.replace(/[^0-9]/g, "").slice(0, 4))}
              onFocus={() => setBirthFocused(true)}
              onBlur={() => setBirthFocused(false)}
              keyboardType="number-pad"
              maxLength={4}
              placeholder="e.g. 1998"
              placeholderTextColor={COLORS.textMuted}
              style={{
                minHeight: 48,
                paddingHorizontal: SPACING.md,
                backgroundColor: COLORS.surface,
                borderWidth: 1,
                borderColor: birthFocused ? COLORS.primary : COLORS.borderSubtle,
                borderRadius: RADII.md,
                color: COLORS.textPrimary,
                fontFamily: FONT_FAMILIES.headlineMedium,
                fontSize: 15,
                fontVariant: ["tabular-nums"],
              }}
            />
          </View>
        </View>

        <View style={{ paddingBottom: SPACING.sm }}>
          <Button variant="primary" fullWidth label="Continue" onPress={handleContinue} />
        </View>
      </ScreenContainer>
    </KeyboardAvoidingView>
  );
}
