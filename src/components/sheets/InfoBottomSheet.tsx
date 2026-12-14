import React from "react";
import { View } from "react-native";
import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { COLORS, SPACING } from "@/theme/tokens";
import { AppBottomSheet } from "./AppBottomSheet";
import { Button } from "../ui/Button";
import { TelemetryText } from "../ui/TelemetryText";

export interface InfoBottomSheetProps {
  sheetRef: React.RefObject<BottomSheetModal | null>;
  title: string;
  bullets?: string[];
  body?: string;
  ctaLabel?: string;
  onDismiss?: () => void;
}

/** Reusable bottom sheet replacing Terms, Privacy, Support, and Race Rules modals. */
export function InfoBottomSheet({
  sheetRef,
  title,
  bullets,
  body,
  ctaLabel = "Got it",
  onDismiss,
}: InfoBottomSheetProps) {
  return (
    <AppBottomSheet sheetRef={sheetRef} title={title} onDismiss={onDismiss}>
      {body ? (
        <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
          {body}
        </TelemetryText>
      ) : null}

      {bullets && bullets.length > 0 ? (
        <View
          style={{
            backgroundColor: COLORS.surface,
            borderColor: COLORS.borderSubtle,
            borderWidth: 1,
            borderRadius: 16,
            padding: SPACING.md,
            gap: SPACING.sm,
          }}
        >
          {bullets.map((line, index) => (
            <TelemetryText
              key={`${index}-${line.slice(0, 12)}`}
              variant="bodySm"
              color={COLORS.textPrimary}
            >
              • {line}
            </TelemetryText>
          ))}
        </View>
      ) : null}

      <Button
        variant="primary"
        fullWidth
        label={ctaLabel}
        onPress={() => sheetRef.current?.dismiss()}
      />
    </AppBottomSheet>
  );
}
