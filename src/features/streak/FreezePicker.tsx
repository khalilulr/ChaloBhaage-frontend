import React, { useEffect, useRef } from "react";
import { View } from "react-native";
import { BottomSheetModal } from "@gorhom/bottom-sheet";
import { AppBottomSheet, Button, TelemetryText } from "@/components";
import { COLORS, SPACING } from "@/theme/tokens";
import { FreezeRow } from "./FreezeRow";

export interface FreezePickerProps {
  visible: boolean;
  dates: string[];
  disabled?: boolean;
  onSelectDate: (date: string) => void;
  onDismiss: () => void;
}

export function FreezePicker({
  visible,
  dates,
  disabled = false,
  onSelectDate,
  onDismiss,
}: FreezePickerProps) {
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
    <AppBottomSheet sheetRef={sheetRef} title="Choose a missed day" onDismiss={onDismiss}>
      <TelemetryText
        style={{
          fontFamily: "PlusJakartaSans_500Medium",
          fontSize: 14,
          color: COLORS.textSecondary,
        }}
      >
        Select which missed day within your freeze window to protect.
      </TelemetryText>

      <View style={{ gap: SPACING.sm, paddingTop: SPACING.xs }}>
        {dates.map((date) => (
          <FreezeRow
            key={date}
            date={date}
            disabled={disabled}
            onPressUseFreeze={(selected) => {
              sheetRef.current?.dismiss();
              onSelectDate(selected);
            }}
          />
        ))}
      </View>

      <Button
        label="Cancel"
        variant="secondary"
        fullWidth
        onPress={() => sheetRef.current?.dismiss()}
      />
    </AppBottomSheet>
  );
}
