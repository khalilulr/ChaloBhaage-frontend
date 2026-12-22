import React, { useCallback, useEffect, useRef } from "react";
import { BackHandler, useWindowDimensions, View } from "react-native";
import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetScrollView,
  type BottomSheetBackdropProps,
} from "@gorhom/bottom-sheet";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialIcons } from "@expo/vector-icons";
import { COLORS, RADII, SPACING } from "@/theme/tokens";
import { Button } from "../ui/Button";
import { TelemetryText } from "../ui/TelemetryText";

export interface AppBottomSheetProps {
  sheetRef: React.RefObject<BottomSheetModal | null>;
  title?: string;
  snapPoints?: (string | number)[];
  enableDynamicSizing?: boolean;
  preventClose?: boolean;
  onDismiss?: () => void;
  children: React.ReactNode;
}

export function AppBottomSheet({
  sheetRef,
  title,
  snapPoints,
  enableDynamicSizing = true,
  preventClose = false,
  onDismiss,
  children,
}: AppBottomSheetProps) {
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const isPresentedRef = useRef(false);

  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (isPresentedRef.current) {
        if (preventClose) {
          return true;
        }
        sheetRef.current?.dismiss();
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [preventClose, sheetRef]);

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        appearsOnIndex={0}
        disappearsOnIndex={-1}
        pressBehavior={preventClose ? "none" : "close"}
        opacity={0.8}
      />
    ),
    [preventClose]
  );

  return (
    <BottomSheetModal
      ref={sheetRef}
      snapPoints={snapPoints}
      enableDynamicSizing={enableDynamicSizing}
      maxDynamicContentSize={Math.round(height * 0.88)}
      enablePanDownToClose={!preventClose}
      enableHandlePanningGesture={!preventClose}
      enableContentPanningGesture={!preventClose}
      onChange={(index) => {
        isPresentedRef.current = index >= 0;
      }}
      onDismiss={() => {
        isPresentedRef.current = false;
        onDismiss?.();
      }}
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
      <BottomSheetScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: SPACING.lg,
          paddingTop: SPACING.xs,
          paddingBottom: Math.max(SPACING.md, insets.bottom + SPACING.sm),
          gap: SPACING.sm,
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
              disabled={preventClose}
              accessibilityLabel={`Close ${title}`}
              onPress={() => {
                if (!preventClose) {
                  sheetRef.current?.dismiss();
                }
              }}
              leftIcon={<MaterialIcons name="close" size={20} color={COLORS.textSecondary} />}
            />
          </View>
        ) : null}

        {children}
      </BottomSheetScrollView>
    </BottomSheetModal>
  );
}
