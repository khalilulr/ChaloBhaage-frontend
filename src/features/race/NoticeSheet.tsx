import React, { useEffect, useRef } from "react";
import { View } from "react-native";
import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { MaterialIcons } from "@expo/vector-icons";
import { AppBottomSheet, Button, TelemetryText } from "@/components";
import { COLORS, RADII, SPACING } from "@/theme/tokens";
import type { RoomNoticeConfig } from "./types";

export interface NoticeSheetProps {
  visible: boolean;
  notice: RoomNoticeConfig | null;
  liveModeText?: string;
  onDismiss: () => void;
}

export function NoticeSheet({ visible, notice, liveModeText, onDismiss }: NoticeSheetProps) {
  const sheetRef = useRef<BottomSheetModal>(null);
  const wasPresentedRef = useRef(false);

  useEffect(() => {
    if (visible && notice) {
      wasPresentedRef.current = true;
      sheetRef.current?.present();
    } else if (wasPresentedRef.current) {
      wasPresentedRef.current = false;
      sheetRef.current?.dismiss();
    }
  }, [notice, visible]);

  return (
    <AppBottomSheet
      sheetRef={sheetRef}
      title={notice?.title ?? "Race Rules & Notice"}
      onDismiss={() => {
        wasPresentedRef.current = false;
        onDismiss();
      }}
    >
      {notice ? (
        <View style={{ gap: SPACING.md }}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: SPACING.xs,
              alignSelf: "flex-start",
              paddingHorizontal: SPACING.sm,
              paddingVertical: 4,
              borderRadius: RADII.full,
              backgroundColor: COLORS.surface,
              borderWidth: 1,
              borderColor: COLORS.borderSubtle,
            }}
          >
            <MaterialIcons name="verified-user" size={14} color={COLORS.electricCyan} />
            <TelemetryText
              style={{
                fontFamily: "PlusJakartaSans_600SemiBold",
                fontSize: 13,
                color: COLORS.electricCyan,
              }}
            >
              Notice version {notice.version}
            </TelemetryText>
          </View>

          <TelemetryText
            style={{
              fontFamily: "PlusJakartaSans_500Medium",
              fontSize: 14,
              lineHeight: 22,
              color: COLORS.textPrimary,
            }}
          >
            {notice.body}
          </TelemetryText>

          {liveModeText ? (
            <View
              style={{
                padding: SPACING.sm,
                borderRadius: RADII.md,
                backgroundColor: COLORS.surface,
                borderWidth: 1,
                borderColor: COLORS.borderSubtle,
                flexDirection: "row",
                alignItems: "flex-start",
                gap: SPACING.sm,
              }}
            >
              <MaterialIcons name="info-outline" size={18} color={COLORS.textSecondary} />
              <TelemetryText
                style={{
                  flex: 1,
                  fontFamily: "PlusJakartaSans_500Medium",
                  fontSize: 13,
                  lineHeight: 19,
                  color: COLORS.textSecondary,
                }}
              >
                {liveModeText}
              </TelemetryText>
            </View>
          ) : null}

          <Button label="Close" variant="primary" onPress={onDismiss} />
        </View>
      ) : null}
    </AppBottomSheet>
  );
}
