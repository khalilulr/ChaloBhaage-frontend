import React, { useEffect, useRef } from "react";
import { View } from "react-native";
import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { MaterialIcons } from "@expo/vector-icons";
import { AppBottomSheet, Button, TelemetryText } from "@/components";
import { COLORS, RADII, SPACING } from "@/theme/tokens";
import { SHARE_STRINGS } from "./strings";
import type { ShareCardItem } from "./types";

export interface RevokeSheetProps {
  card: ShareCardItem | null;
  isRevoking: boolean;
  errorMessage: string | null;
  onConfirm: () => void;
  onDismiss: () => void;
}

export function RevokeSheet({
  card,
  isRevoking,
  errorMessage,
  onConfirm,
  onDismiss,
}: RevokeSheetProps) {
  const sheetRef = useRef<BottomSheetModal>(null);
  const wasPresentedRef = useRef(false);

  useEffect(() => {
    if (card) {
      wasPresentedRef.current = true;
      sheetRef.current?.present();
    } else if (wasPresentedRef.current) {
      wasPresentedRef.current = false;
      sheetRef.current?.dismiss();
    }
  }, [card]);

  return (
    <AppBottomSheet
      sheetRef={sheetRef}
      title={SHARE_STRINGS.revokeSheetTitle}
      preventClose={isRevoking}
      onDismiss={() => {
        wasPresentedRef.current = false;
        onDismiss();
      }}
    >
      <View style={{ gap: SPACING.md }}>
        <TelemetryText
          style={{
            fontFamily: "PlusJakartaSans_500Medium",
            fontSize: 14,
            lineHeight: 21,
            color: COLORS.textSecondary,
          }}
        >
          {SHARE_STRINGS.revokeSheetBody}
        </TelemetryText>

        {errorMessage ? (
          <View
            accessibilityRole="alert"
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: SPACING.xs,
              padding: SPACING.sm,
              borderRadius: RADII.md,
              backgroundColor: COLORS.surface,
              borderWidth: 1,
              borderColor: COLORS.error,
            }}
          >
            <MaterialIcons name="error-outline" size={16} color={COLORS.error} />
            <TelemetryText
              style={{
                flex: 1,
                fontFamily: "PlusJakartaSans_600SemiBold",
                fontSize: 13,
                color: COLORS.error,
              }}
            >
              {errorMessage}
            </TelemetryText>
          </View>
        ) : null}

        <View style={{ gap: SPACING.sm }}>
          <Button
            label={errorMessage ? SHARE_STRINGS.tryAgainCta : SHARE_STRINGS.revokeConfirmCta}
            variant="danger"
            loading={isRevoking}
            disabled={isRevoking}
            onPress={onConfirm}
          />
          <Button
            label={SHARE_STRINGS.revokeCancelCta}
            variant="secondary"
            disabled={isRevoking}
            onPress={onDismiss}
          />
        </View>
      </View>
    </AppBottomSheet>
  );
}
