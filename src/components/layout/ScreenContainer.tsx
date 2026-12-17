import React from "react";
import {
  RefreshControlProps,
  ScrollView,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { SafeAreaView, type Edge } from "react-native-safe-area-context";
import { COLORS, SPACING } from "@/theme/tokens";
import { useAppStore } from "@/stores/useAppStore";
import { GlobalStateBanner } from "../feedback/GlobalStateBanner";

export interface ScreenContainerProps {
  children: React.ReactNode;
  scrollable?: boolean;
  edges?: Edge[];
  horizontalPadding?: number;
  bottomPadding?: number;
  showOfflineBanner?: boolean;
  refreshControl?: React.ReactElement<RefreshControlProps>;
  style?: StyleProp<ViewStyle>;
  contentContainerStyle?: StyleProp<ViewStyle>;
}

export function ScreenContainer({
  children,
  scrollable = true,
  edges = ["top", "left", "right"],
  horizontalPadding = SPACING.md,
  bottomPadding = SPACING.lg,
  showOfflineBanner = true,
  refreshControl,
  style,
  contentContainerStyle,
}: ScreenContainerProps) {
  const isOffline = useAppStore((s) => s.isOffline);

  const inner = (
    <>
      {showOfflineBanner && isOffline ? (
        <View style={{ marginBottom: SPACING.md }}>
          <GlobalStateBanner variant="offline" />
        </View>
      ) : null}
      {children}
    </>
  );

  return (
    <SafeAreaView edges={edges} style={[{ flex: 1, backgroundColor: COLORS.canvas }, style]}>
      {scrollable ? (
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          refreshControl={refreshControl}
          contentContainerStyle={[
            {
              paddingHorizontal: horizontalPadding,
              paddingTop: SPACING.md,
              paddingBottom: bottomPadding,
              gap: SPACING.md,
              flexGrow: 1,
            },
            contentContainerStyle,
          ]}
        >
          {inner}
        </ScrollView>
      ) : (
        <View
          style={[
            {
              flex: 1,
              paddingHorizontal: horizontalPadding,
              paddingTop: SPACING.md,
              paddingBottom: bottomPadding,
            },
            contentContainerStyle,
          ]}
        >
          {inner}
        </View>
      )}
    </SafeAreaView>
  );
}
