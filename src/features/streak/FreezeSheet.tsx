import React, { useEffect, useRef } from "react";
import { View } from "react-native";
import { BottomSheetModal } from "@gorhom/bottom-sheet";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { AppBottomSheet, Button, TelemetryText } from "@/components";
import { COLORS, RADII, SPACING } from "@/theme/tokens";
import { formatLocaleStreakDate } from "./streakLogic";
import type { StreakErrorCode } from "./types";

export interface FreezeSheetProps {
  date: string | null;
  availableFreezes: number;
  priceCoins: number | null;
  isConfirming: boolean;
  errorCode: StreakErrorCode | null;
  errorMessage: string | null;
  canRetrySameKey: boolean;
  onConfirm: () => void;
  onDismiss: () => void;
  onPressBuyFreeze: () => void;
  onPressSignIn: () => void;
}

export function FreezeSheet({
  date,
  availableFreezes,
  priceCoins,
  isConfirming,
  errorCode,
  errorMessage,
  canRetrySameKey,
  onConfirm,
  onDismiss,
  onPressBuyFreeze,
  onPressSignIn,
}: FreezeSheetProps) {
  const sheetRef = useRef<BottomSheetModal | null>(null);
  const wasPresentedRef = useRef(false);

  useEffect(() => {
    if (date) {
      wasPresentedRef.current = true;
      sheetRef.current?.present();
    } else if (wasPresentedRef.current) {
      wasPresentedRef.current = false;
      sheetRef.current?.dismiss();
    }
  }, [date]);

  const shortDate = date ? formatLocaleStreakDate(date, "short") : "";
  const accessibleDate = date ? formatLocaleStreakDate(date, "accessible") : "";
  const nextRemaining = Math.max(0, availableFreezes - 1);

  return (
    <AppBottomSheet
      sheetRef={sheetRef}
      title={date ? `Protect ${shortDate}?` : "Protect missed day"}
      preventClose={isConfirming}
      onDismiss={() => {
        if (!isConfirming) {
          onDismiss();
        }
      }}
    >
      {date ? (
        <View style={{ gap: SPACING.md }}>
          <View
            style={{
              backgroundColor: COLORS.canvas,
              borderRadius: RADII.md,
              borderWidth: 1,
              borderColor: COLORS.borderSubtle,
              padding: SPACING.md,
              gap: SPACING.sm,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm }}>
              <MaterialCommunityIcons name="snowflake" size={20} color={COLORS.electricCyan} />
              <TelemetryText
                style={{
                  fontFamily: "PlusJakartaSans_700Bold",
                  fontSize: 15,
                  color: COLORS.textPrimary,
                }}
              >
                Missed day: {accessibleDate}
              </TelemetryText>
            </View>

            <TelemetryText
              style={{
                fontFamily: "PlusJakartaSans_600SemiBold",
                fontSize: 14,
                color: COLORS.electricCyan,
              }}
            >
              Freezes remaining: {availableFreezes} → {nextRemaining}
            </TelemetryText>

            <TelemetryText
              style={{
                fontFamily: "PlusJakartaSans_500Medium",
                fontSize: 13,
                lineHeight: 19,
                color: COLORS.textSecondary,
              }}
            >
              A freeze protects one missed day so your streak stays intact.
            </TelemetryText>
          </View>

          {errorMessage ? (
            <View
              accessibilityRole="alert"
              style={{
                backgroundColor: "rgba(239, 68, 68, 0.14)",
                borderRadius: RADII.md,
                borderWidth: 1,
                borderColor: "rgba(239, 68, 68, 0.45)",
                padding: SPACING.md,
                gap: SPACING.sm,
              }}
            >
              <TelemetryText
                style={{
                  fontFamily: "PlusJakartaSans_600SemiBold",
                  fontSize: 13,
                  lineHeight: 19,
                  color: COLORS.error,
                }}
              >
                {errorMessage}
              </TelemetryText>

              {errorCode === "NO_FREEZES_AVAILABLE" ? (
                <Button
                  label={
                    priceCoins !== null
                      ? `Buy a freeze · ${priceCoins} coins`
                      : "Buy a freeze in Wallet Shop"
                  }
                  variant="primary"
                  fullWidth
                  onPress={() => {
                    sheetRef.current?.dismiss();
                    onPressBuyFreeze();
                  }}
                />
              ) : null}

              {errorCode === "ACCOUNT_REQUIRED" ? (
                <Button
                  label="Sign in to continue"
                  variant="primary"
                  fullWidth
                  onPress={() => {
                    sheetRef.current?.dismiss();
                    onPressSignIn();
                  }}
                />
              ) : null}
            </View>
          ) : null}

          <View style={{ gap: SPACING.sm }}>
            {errorCode === "NO_FREEZES_AVAILABLE" || errorCode === "ACCOUNT_REQUIRED" ? null : (
              <Button
                label={canRetrySameKey ? "Try again" : "Confirm Freeze"}
                variant="primary"
                fullWidth
                loading={isConfirming}
                disabled={isConfirming || errorCode === "DATE_NOT_FREEZABLE"}
                onPress={onConfirm}
              />
            )}

            <Button
              label="Cancel"
              variant="secondary"
              fullWidth
              disabled={isConfirming}
              onPress={() => {
                if (!isConfirming) {
                  sheetRef.current?.dismiss();
                }
              }}
            />
          </View>
        </View>
      ) : null}
    </AppBottomSheet>
  );
}
