import React, { useEffect, useRef } from "react";
import { View } from "react-native";
import { BottomSheetModal } from "@gorhom/bottom-sheet";
import { MaterialIcons } from "@expo/vector-icons";
import { AppBottomSheet, Button, TelemetryText } from "@/components";
import { COLORS, RADII, SPACING } from "@/theme/tokens";
import { ProOnlyState } from "./ProOnlyState";
import { WALLET_STRINGS } from "./strings";
import type { PurchaseErrorCode, PurchaseResult, ShopItem } from "./types";
import { formatLocaleCoins } from "./walletLogic";

export interface PurchaseSheetProps {
  item: ShopItem | null;
  availableCoins: number;
  currency: string;
  isConfirming: boolean;
  result: PurchaseResult | null;
  errorCode: PurchaseErrorCode | null;
  errorMessage: string | null;
  shortfall: number | null;
  retryWithSameKey: boolean;
  proOnlyModalItem: ShopItem | null;
  onConfirm: () => void;
  onDismiss: () => void;
  onUpgradeToPro: () => void;
  onPressSignIn: () => void;
}

export function PurchaseSheet({
  item,
  availableCoins,
  currency,
  isConfirming,
  result,
  errorCode,
  errorMessage,
  shortfall,
  retryWithSameKey,
  proOnlyModalItem,
  onConfirm,
  onDismiss,
  onUpgradeToPro,
  onPressSignIn,
}: PurchaseSheetProps) {
  const sheetRef = useRef<BottomSheetModal | null>(null);
  const wasPresentedRef = useRef(false);
  const activeItem = proOnlyModalItem ?? item;

  useEffect(() => {
    if (activeItem) {
      wasPresentedRef.current = true;
      sheetRef.current?.present();
    } else if (wasPresentedRef.current) {
      wasPresentedRef.current = false;
      sheetRef.current?.dismiss();
    }
  }, [activeItem]);

  const isProLockedView = Boolean(proOnlyModalItem) || errorCode === "PRO_REQUIRED";
  const previewBalanceAfter = activeItem ? availableCoins - activeItem.price : availableCoins;

  return (
    <AppBottomSheet
      sheetRef={sheetRef}
      title={
        result
          ? WALLET_STRINGS.purchaseSuccessTitle
          : isProLockedView
            ? WALLET_STRINGS.proOnlyTitle
            : (activeItem?.name ?? "Confirm purchase")
      }
      preventClose={isConfirming}
      onDismiss={() => {
        if (!isConfirming) {
          onDismiss();
        }
      }}
    >
      {activeItem ? (
        result ? (
          <View style={{ gap: SPACING.md }}>
            <View
              style={{
                backgroundColor: "rgba(16, 185, 129, 0.12)",
                borderWidth: 1,
                borderColor: "rgba(16, 185, 129, 0.38)",
                borderRadius: RADII.md,
                padding: SPACING.md,
                gap: SPACING.sm,
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm }}>
                <MaterialIcons name="check-circle" size={24} color={COLORS.success} />
                <View style={{ flex: 1 }}>
                  <TelemetryText
                    style={{
                      fontFamily: "PlusJakartaSans_700Bold",
                      fontSize: 16,
                      color: COLORS.textPrimary,
                    }}
                  >
                    {result.item.name}
                  </TelemetryText>
                  <TelemetryText
                    style={{
                      fontFamily: "PlusJakartaSans_500Medium",
                      fontSize: 13,
                      color: COLORS.success,
                    }}
                  >
                    {WALLET_STRINGS.purchaseSuccessSubtitle}
                  </TelemetryText>
                </View>
              </View>

              <View style={{ gap: 4, paddingTop: SPACING.xs }}>
                <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                  <TelemetryText style={{ fontSize: 13, color: COLORS.textSecondary }}>
                    Balance before
                  </TelemetryText>
                  <TelemetryText
                    style={{
                      fontFamily: "PlusJakartaSans_600SemiBold",
                      fontSize: 13,
                      color: COLORS.textPrimary,
                    }}
                  >
                    {formatLocaleCoins(result.balanceBefore)} {currency}
                  </TelemetryText>
                </View>
                <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                  <TelemetryText style={{ fontSize: 13, color: COLORS.textSecondary }}>
                    Balance after
                  </TelemetryText>
                  <TelemetryText
                    style={{
                      fontFamily: "PlusJakartaSans_700Bold",
                      fontSize: 13,
                      color: COLORS.primary,
                    }}
                  >
                    {formatLocaleCoins(result.balanceAfter)} {currency}
                  </TelemetryText>
                </View>
              </View>
            </View>

            <Button
              label="Done"
              variant="primary"
              fullWidth
              onPress={() => sheetRef.current?.dismiss()}
            />
          </View>
        ) : isProLockedView ? (
          <View style={{ gap: SPACING.md }}>
            <ProOnlyState
              message={errorMessage}
              onUpgradeToPro={() => {
                sheetRef.current?.dismiss();
                onUpgradeToPro();
              }}
            />
            <Button
              label="Cancel"
              variant="secondary"
              fullWidth
              onPress={() => sheetRef.current?.dismiss()}
            />
          </View>
        ) : (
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
              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <TelemetryText style={{ fontSize: 14, color: COLORS.textSecondary }}>
                  Item price
                </TelemetryText>
                <TelemetryText
                  style={{
                    fontFamily: "BarlowCondensed_700Bold",
                    fontSize: 22,
                    color: COLORS.royalGold,
                  }}
                >
                  {formatLocaleCoins(activeItem.price)} {currency}
                </TelemetryText>
              </View>

              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <TelemetryText style={{ fontSize: 13, color: COLORS.textSecondary }}>
                  Balance before
                </TelemetryText>
                <TelemetryText
                  style={{
                    fontFamily: "PlusJakartaSans_600SemiBold",
                    fontSize: 13,
                    color: COLORS.textPrimary,
                  }}
                >
                  {formatLocaleCoins(availableCoins)} {currency}
                </TelemetryText>
              </View>

              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <TelemetryText style={{ fontSize: 13, color: COLORS.textSecondary }}>
                  Balance after (preview)
                </TelemetryText>
                <TelemetryText
                  style={{
                    fontFamily: "PlusJakartaSans_700Bold",
                    fontSize: 13,
                    color: previewBalanceAfter < 0 ? COLORS.error : COLORS.primary,
                  }}
                >
                  {formatLocaleCoins(previewBalanceAfter)} {currency}
                </TelemetryText>
              </View>
            </View>

            {errorMessage ? (
              <View
                accessibilityRole="alert"
                style={{
                  backgroundColor: "rgba(239, 68, 68, 0.14)",
                  borderWidth: 1,
                  borderColor: "rgba(239, 68, 68, 0.45)",
                  borderRadius: RADII.md,
                  padding: SPACING.md,
                  gap: SPACING.xs,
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

                {errorCode === "INSUFFICIENT_COINS" ? (
                  <TelemetryText
                    style={{
                      fontFamily: "PlusJakartaSans_500Medium",
                      fontSize: 13,
                      lineHeight: 18,
                      color: COLORS.textSecondary,
                    }}
                  >
                    {shortfall !== null
                      ? `Shortfall: ${formatLocaleCoins(shortfall)} ${currency}. `
                      : ""}
                    {WALLET_STRINGS.earnCoinsHint}
                  </TelemetryText>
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
              {errorCode === "INSUFFICIENT_COINS" ||
              errorCode === "ALREADY_OWNED" ||
              errorCode === "MAX_REACHED" ||
              errorCode === "ITEM_UNAVAILABLE" ||
              errorCode === "ACCOUNT_REQUIRED" ? null : (
                <Button
                  label={retryWithSameKey ? "Try again" : "Confirm Purchase"}
                  variant="primary"
                  fullWidth
                  loading={isConfirming}
                  disabled={isConfirming}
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
        )
      ) : null}
    </AppBottomSheet>
  );
}
