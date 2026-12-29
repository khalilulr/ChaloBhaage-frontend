import React, { useEffect, useRef } from "react";
import { ActivityIndicator, Modal, View } from "react-native";
import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { MaterialIcons } from "@expo/vector-icons";
import { AppBottomSheet, Button, Card, TelemetryText } from "@/components";
import { COLORS, FONT_FAMILIES, RADII, SPACING } from "@/theme/tokens";
import { LIVE_RACE_STRINGS } from "./strings";

export interface LiveLeaveSheetProps {
  visible: boolean;
  isLeaving: boolean;
  errorMessage: string | null;
  partialSaveFailure: {
    message: string;
    retryable: boolean;
  } | null;
  onKeepRunning: () => void;
  onConfirmLeave: () => void;
  onContinueAfterLeaveFailure: () => void;
}

export function LiveLeaveSheet({
  visible,
  isLeaving,
  errorMessage,
  partialSaveFailure,
  onKeepRunning,
  onConfirmLeave,
  onContinueAfterLeaveFailure,
}: LiveLeaveSheetProps) {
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

  const handleDismiss = () => {
    wasPresentedRef.current = false;
    if (partialSaveFailure) {
      onContinueAfterLeaveFailure();
      return;
    }
    onKeepRunning();
  };

  const displayError = partialSaveFailure?.message ?? errorMessage;
  const sheetTitle = partialSaveFailure
    ? LIVE_RACE_STRINGS.leavePartialFailedTitle
    : LIVE_RACE_STRINGS.leaveTitle;

  return (
    <AppBottomSheet
      sheetRef={sheetRef}
      title={sheetTitle}
      preventClose={isLeaving}
      onDismiss={handleDismiss}
    >
      <View style={{ gap: SPACING.md }}>
        <TelemetryText variant="bodyMd" color={COLORS.textSecondary} style={{ fontSize: 15 }}>
          {LIVE_RACE_STRINGS.leaveBody}
        </TelemetryText>

        {displayError ? (
          <View
            style={{
              padding: SPACING.sm,
              borderRadius: RADII.md,
              backgroundColor: "rgba(239,68,68,0.12)",
              borderWidth: 1,
              borderColor: COLORS.error,
              flexDirection: "row",
              alignItems: "center",
              gap: SPACING.xs,
            }}
          >
            <MaterialIcons name="error-outline" size={18} color={COLORS.error} />
            <TelemetryText variant="bodySm" color={COLORS.error} style={{ flex: 1, fontSize: 13 }}>
              {displayError}
            </TelemetryText>
          </View>
        ) : null}

        {partialSaveFailure ? (
          <View style={{ flexDirection: "row", gap: SPACING.sm }}>
            <Button
              label={LIVE_RACE_STRINGS.leaveContinueWithoutSaveCta}
              variant="secondary"
              disabled={isLeaving}
              onPress={onContinueAfterLeaveFailure}
              style={{ flex: 1 }}
            />
            {partialSaveFailure.retryable ? (
              <Button
                label={LIVE_RACE_STRINGS.leavePartialRetryCta}
                variant="primary"
                loading={isLeaving}
                disabled={isLeaving}
                onPress={onConfirmLeave}
                style={{ flex: 1 }}
              />
            ) : null}
          </View>
        ) : (
          <View style={{ flexDirection: "row", gap: SPACING.sm }}>
            <Button
              label={LIVE_RACE_STRINGS.keepRunningCta}
              variant="secondary"
              disabled={isLeaving}
              onPress={onKeepRunning}
              style={{ flex: 1 }}
            />
            <Button
              label={LIVE_RACE_STRINGS.leaveConfirmCta}
              variant="danger"
              loading={isLeaving}
              disabled={isLeaving}
              onPress={onConfirmLeave}
              style={{ flex: 1 }}
            />
          </View>
        )}
      </View>
    </AppBottomSheet>
  );
}

export interface LiveProUpsellSheetProps {
  visible: boolean;
  onClose: () => void;
  onUpgrade: () => void;
}

export function LiveProUpsellSheet({ visible, onClose, onUpgrade }: LiveProUpsellSheetProps) {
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

  const handleDismiss = () => {
    wasPresentedRef.current = false;
    onClose();
  };

  return (
    <AppBottomSheet
      sheetRef={sheetRef}
      title={LIVE_RACE_STRINGS.proUpsellTitle}
      onDismiss={handleDismiss}
    >
      <View style={{ gap: SPACING.md }}>
        <TelemetryText variant="bodyMd" color={COLORS.textSecondary} style={{ fontSize: 15 }}>
          {LIVE_RACE_STRINGS.proUpsellBody}
        </TelemetryText>
        <Button
          label={LIVE_RACE_STRINGS.goProCta}
          variant="primary"
          fullWidth
          onPress={onUpgrade}
        />
      </View>
    </AppBottomSheet>
  );
}

export interface SavingOverlayProps {
  visible: boolean;
  isSaving: boolean;
  errorMessage: string | null;
  canRetry?: boolean;
  isInsufficientGps?: boolean;
  onRetry: () => void;
  onSkipToResults?: () => void;
}

export function SavingOverlay({
  visible,
  isSaving,
  errorMessage,
  canRetry = true,
  isInsufficientGps = false,
  onRetry,
  onSkipToResults,
}: SavingOverlayProps) {
  if (!visible) return null;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={() => {}}>
      <View
        style={{
          flex: 1,
          backgroundColor: "rgba(11, 14, 20, 0.9)",
          alignItems: "center",
          justifyContent: "center",
          padding: SPACING.lg,
        }}
      >
        <Card
          variant="surface"
          padding={SPACING.lg}
          style={{ width: "100%", maxWidth: 340, alignItems: "center", gap: SPACING.md }}
        >
          {errorMessage && !isSaving ? (
            <>
              <MaterialIcons name="error-outline" size={36} color={COLORS.error} />
              <TelemetryText
                variant="headlineMd"
                color={COLORS.textPrimary}
                style={{ fontFamily: FONT_FAMILIES.headlineBold, textAlign: "center" }}
              >
                {isInsufficientGps
                  ? LIVE_RACE_STRINGS.insufficientGpsTitle
                  : LIVE_RACE_STRINGS.saveFailedTitle}
              </TelemetryText>
              <TelemetryText
                variant="bodySm"
                color={COLORS.textSecondary}
                style={{ fontSize: 14, textAlign: "center" }}
              >
                {isInsufficientGps ? LIVE_RACE_STRINGS.insufficientGpsBody : errorMessage}
              </TelemetryText>
              {canRetry ? (
                <Button
                  label={LIVE_RACE_STRINGS.retryCta}
                  variant="primary"
                  fullWidth
                  onPress={onRetry}
                />
              ) : null}
              {(!canRetry || isInsufficientGps) && onSkipToResults ? (
                <Button
                  label={LIVE_RACE_STRINGS.viewResultsCta}
                  variant={canRetry ? "secondary" : "primary"}
                  fullWidth
                  onPress={onSkipToResults}
                />
              ) : null}
            </>
          ) : (
            <>
              <ActivityIndicator size="large" color={COLORS.primary} />
              <TelemetryText
                variant="headlineMd"
                color={COLORS.textPrimary}
                style={{ fontFamily: FONT_FAMILIES.headlineBold, textAlign: "center" }}
              >
                {LIVE_RACE_STRINGS.savingOverlayTitle}
              </TelemetryText>
              <TelemetryText
                variant="bodySm"
                color={COLORS.textSecondary}
                style={{ fontSize: 14, textAlign: "center" }}
              >
                {LIVE_RACE_STRINGS.savingOverlayBody}
              </TelemetryText>
            </>
          )}
        </Card>
      </View>
    </Modal>
  );
}
