import React, { useEffect, useRef } from "react";
import { View } from "react-native";
import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { MaterialIcons } from "@expo/vector-icons";
import { AppBottomSheet, Button, TelemetryText } from "@/components";
import { COLORS, RADII, SPACING } from "@/theme/tokens";

export interface LeaveDialogProps {
  visible: boolean;
  title: string;
  body: string;
  confirmLabel: string;
  cancelLabel: string;
  isBusy?: boolean;
  errorMessage?: string | null;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function LeaveDialog({
  visible,
  title,
  body,
  confirmLabel,
  cancelLabel,
  isBusy = false,
  errorMessage,
  destructive = true,
  onConfirm,
  onCancel,
}: LeaveDialogProps) {
  const sheetRef = useRef<BottomSheetModal>(null);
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
      title={title}
      preventClose={isBusy}
      onDismiss={() => {
        wasPresentedRef.current = false;
        onCancel();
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
          {body}
        </TelemetryText>

        {errorMessage ? (
          <View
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
            label={confirmLabel}
            variant={destructive ? "danger" : "primary"}
            loading={isBusy}
            disabled={isBusy}
            onPress={onConfirm}
          />
          <Button label={cancelLabel} variant="secondary" disabled={isBusy} onPress={onCancel} />
        </View>
      </View>
    </AppBottomSheet>
  );
}
