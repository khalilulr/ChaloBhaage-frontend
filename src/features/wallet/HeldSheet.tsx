import React, { useEffect, useRef } from "react";
import { View } from "react-native";
import { BottomSheetModal } from "@gorhom/bottom-sheet";
import { MaterialIcons } from "@expo/vector-icons";
import { AppBottomSheet, Button, TelemetryText } from "@/components";
import { COLORS, RADII, SPACING } from "@/theme/tokens";
import { WALLET_STRINGS } from "./strings";
import { formatLocaleCoins } from "./walletLogic";

export interface HeldSheetProps {
  visible: boolean;
  heldAmount: number;
  currency: string;
  heldExplanation: string | null;
  onDismiss: () => void;
}

export function HeldSheet({
  visible,
  heldAmount,
  currency,
  heldExplanation,
  onDismiss,
}: HeldSheetProps) {
  const sheetRef = useRef<BottomSheetModal | null>(null);
  const wasPresentedRef = useRef(false);

  useEffect(() => {
    if (visible) {
      wasPresentedRef.current = true;
      sheetRef.current?.present();
    } else if (wasPresentedRef.current) {
      wasPresentedRef.current = false;
      sheetRef.current?.dismiss();
    }
  }, [visible]);

  return (
    <AppBottomSheet
      sheetRef={sheetRef}
      title={WALLET_STRINGS.heldButtonTitle}
      onDismiss={onDismiss}
    >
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
            <MaterialIcons name="hourglass-top" size={20} color={COLORS.warning} />
            <TelemetryText
              style={{
                fontFamily: "BarlowCondensed_700Bold",
                fontSize: 28,
                color: COLORS.warning,
              }}
            >
              {formatLocaleCoins(heldAmount)} {currency}
            </TelemetryText>
          </View>

          {heldExplanation ? (
            <TelemetryText
              style={{
                fontFamily: "PlusJakartaSans_500Medium",
                fontSize: 14,
                lineHeight: 21,
                color: COLORS.textSecondary,
              }}
            >
              {heldExplanation}
            </TelemetryText>
          ) : null}
        </View>

        <Button
          label={WALLET_STRINGS.heldSheetAction}
          variant="primary"
          fullWidth
          onPress={() => sheetRef.current?.dismiss()}
        />
      </View>
    </AppBottomSheet>
  );
}
