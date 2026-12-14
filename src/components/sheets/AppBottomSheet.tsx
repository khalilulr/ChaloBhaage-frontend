import React, { useCallback } from "react";
import { View } from "react-native";
import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetView,
  type BottomSheetBackdropProps,
} from "@gorhom/bottom-sheet";
import { MaterialIcons } from "@expo/vector-icons";
import { COLORS, RADII, SPACING } from "@/theme/tokens";
import { Button } from "../ui/Button";
import { TelemetryText } from "../ui/TelemetryText";

export interface AppBottomSheetProps {
  sheetRef: React.RefObject<BottomSheetModal | null>;
  title?: string;
  snapPoints?: (string | number)[];
  enableDynamicSizing?: boolean;
  onDismiss?: () => void;
  children: React.ReactNode;
}

export function AppBottomSheet({
  sheetRef,
  title,
  snapPoints,
  enableDynamicSizing = true,
  onDismiss,
  children,
}: AppBottomSheetProps) {
  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        appearsOnIndex={0}
        disappearsOnIndex={-1}
        opacity={0.8}
      />
    ),
    []
  );

  return (
    <BottomSheetModal
      ref={sheetRef}
      snapPoints={snapPoints}
      enableDynamicSizing={enableDynamicSizing}
      enablePanDownToClose
      onDismiss={onDismiss}
      backdropComponent={renderBackdrop}
      backgroundStyle={{
        backgroundColor: COLORS.elevated,
        borderTopLeftRadius: RADII.xl,
        borderTopRightRadius: RADII.xl,
        borderTopWidth: 1,
        borderColor: COLORS.borderSubtle,
      }}
      handleIndicatorStyle={{
        backgroundColor: COLORS.borderSubtle,
        width: 40,
        height: 4,
      }}
    >
      <BottomSheetView
        style={{
          paddingHorizontal: SPACING.lg,
          paddingTop: SPACING.sm,
          paddingBottom: SPACING.xl,
          gap: SPACING.md,
        }}
      >
        {title ? (
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: SPACING.sm,
            }}
          >
            <TelemetryText variant="headlineLg" color={COLORS.onElevated}>
              {title}
            </TelemetryText>
            <Button
              variant="icon"
              accessibilityLabel={`Close ${title}`}
              onPress={() => sheetRef.current?.dismiss()}
              leftIcon={
                <MaterialIcons
                  name="close"
                  size={20}
                  color={COLORS.textSecondary}
                />
              }
            />
          </View>
        ) : null}

        {children}
      </BottomSheetView>
    </BottomSheetModal>
  );
}
