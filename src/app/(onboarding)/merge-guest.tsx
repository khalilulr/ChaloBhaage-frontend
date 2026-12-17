import React, { useCallback, useState } from "react";
import { BackHandler, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { MaterialIcons } from "@expo/vector-icons";
import { Button, Card, ConfirmModal, ScreenContainer, TelemetryText } from "@/components";
import { MOCK_GUEST_SUMMARY } from "@/mocks";
import { resolvePostAuthHref } from "@/navigation/authRedirect";
import { mockAuthService } from "@/services/auth";
import { useAppStore } from "@/stores/useAppStore";
import { COLORS, RADII, SPACING } from "@/theme/tokens";

type MergeViewState = "prompt" | "success" | "failure";

export default function MergeGuestDataScreen() {
  const router = useRouter();
  const isOffline = useAppStore((s) => s.isOffline);
  const setOffline = useAppStore((s) => s.setOffline);
  const mergeGuestProgress = useAppStore((s) => s.mergeGuestProgress);
  const clearGuestFlags = useAppStore((s) => s.clearGuestFlags);
  const signInAsUser = useAppStore((s) => s.signInAsUser);
  const guestData = useAppStore((s) => s.guestData);
  const pendingRedirect = useAppStore((s) => s.pendingRedirect);

  const summary =
    guestData.runs.length > 0 || guestData.coins > 0 || guestData.heldCoins > 0
      ? {
          runs: guestData.runs.length,
          coins: guestData.coins,
          heldCoins: guestData.heldCoins,
        }
      : MOCK_GUEST_SUMMARY;

  const [viewState, setViewState] = useState<MergeViewState>("prompt");
  const [submitting, setSubmitting] = useState(false);
  const [discardConfirmVisible, setDiscardConfirmVisible] = useState(false);
  const [mergedSummary, setMergedSummary] = useState(summary);

  // Rule: Prevent Android hardware back out of guest-merge flow mid-way.
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener("hardwareBackPress", () => {
        if (discardConfirmVisible) {
          setDiscardConfirmVisible(false);
          return true;
        }
        return true;
      });
      return () => sub.remove();
    }, [discardConfirmVisible])
  );

  const handleConfirmDiscardGuest = () => {
    setDiscardConfirmVisible(false);
    clearGuestFlags();
    signInAsUser();
    router.replace(resolvePostAuthHref());
  };

  const handleMerge = async () => {
    const snapshot = summary;
    setSubmitting(true);
    const res = await mockAuthService.mergeGuestData(snapshot);
    setSubmitting(false);

    if (!res.ok) {
      setViewState("failure");
      return;
    }

    setMergedSummary(snapshot);
    mergeGuestProgress();
    setViewState("success");
  };

  return (
    <ScreenContainer
      scrollable={false}
      showOfflineBanner={false}
      horizontalPadding={0}
      bottomPadding={0}
      contentContainerStyle={{ justifyContent: "flex-end" }}
    >
      <View
        style={{
          backgroundColor: COLORS.elevated,
          borderTopWidth: 1,
          borderTopColor: COLORS.borderSubtle,
          borderTopLeftRadius: RADII.xl,
          borderTopRightRadius: RADII.xl,
          padding: SPACING.lg,
          gap: SPACING.md,
        }}
      >
        {/* Top Handle */}
        <View
          style={{
            width: 40,
            height: 4,
            borderRadius: RADII.full,
            backgroundColor: COLORS.borderSubtle,
            alignSelf: "center",
          }}
        />

        {viewState === "prompt" ? (
          <View style={{ gap: SPACING.md }}>
            <View
              style={{
                flexDirection: "row",
                alignItems: "flex-start",
                justifyContent: "space-between",
                gap: SPACING.sm,
              }}
            >
              <View style={{ flex: 1, gap: SPACING.xs }}>
                <TelemetryText variant="headlineLg" color={COLORS.onElevated}>
                  Keep your guest progress?
                </TelemetryText>
                <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
                  We found runs and coins from your guest session on this device.
                </TelemetryText>
              </View>
              <Button
                variant="icon"
                accessibilityLabel="Close"
                onPress={() => setDiscardConfirmVisible(true)}
                leftIcon={<MaterialIcons name="close" size={20} color={COLORS.textSecondary} />}
                style={{ backgroundColor: COLORS.surface }}
              />
            </View>

            {/* Summary Tiles */}
            <View style={{ flexDirection: "row", gap: SPACING.sm }}>
              <Card variant="surface" padding={SPACING.gap} style={{ flex: 1, gap: SPACING.xs }}>
                <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
                  RUNS
                </TelemetryText>
                <TelemetryText variant="displayStat" color={COLORS.textPrimary} tabular>
                  {summary.runs}
                </TelemetryText>
              </Card>
              <Card variant="surface" padding={SPACING.gap} style={{ flex: 1, gap: SPACING.xs }}>
                <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
                  COINS
                </TelemetryText>
                <TelemetryText variant="displayStat" color={COLORS.royalGold} tabular>
                  {summary.coins}
                </TelemetryText>
              </Card>
              <Card variant="surface" padding={SPACING.gap} style={{ flex: 1, gap: SPACING.xs }}>
                <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
                  HELD COINS
                </TelemetryText>
                <TelemetryText variant="displayStat" color={COLORS.warning} tabular>
                  {summary.heldCoins}
                </TelemetryText>
              </Card>
            </View>

            {/* Note */}
            <View
              style={{
                backgroundColor: COLORS.surface,
                borderWidth: 1,
                borderColor: COLORS.borderSubtle,
                borderRadius: RADII.md,
                paddingHorizontal: SPACING.md,
                paddingVertical: SPACING.sm,
                flexDirection: "row",
                alignItems: "center",
                gap: SPACING.sm,
              }}
            >
              <MaterialIcons name="info" size={18} color={COLORS.textSecondary} />
              <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
                This can&apos;t be undone
              </TelemetryText>
            </View>

            <View style={{ gap: SPACING.sm, paddingTop: SPACING.xs }}>
              <Button
                variant="primary"
                fullWidth
                loading={submitting}
                label="Merge into my account"
                onPress={handleMerge}
              />
              <Button
                variant="ghost"
                fullWidth
                label="Start fresh"
                onPress={() => setDiscardConfirmVisible(true)}
                style={{ backgroundColor: COLORS.surface }}
              />
            </View>
          </View>
        ) : null}

        {viewState === "success" ? (
          <View
            style={{
              alignItems: "center",
              gap: SPACING.md,
              paddingVertical: SPACING.sm,
            }}
          >
            <View
              style={{
                width: 64,
                height: 64,
                borderRadius: RADII.full,
                backgroundColor: COLORS.surface,
                borderWidth: 1,
                borderColor: COLORS.success,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <MaterialIcons name="check-circle" size={32} color={COLORS.success} />
            </View>
            <View style={{ alignItems: "center", gap: SPACING.xs }}>
              <TelemetryText variant="headlineLg" color={COLORS.onElevated}>
                Progress merged
              </TelemetryText>
              <TelemetryText
                variant="bodySm"
                color={COLORS.textSecondary}
                style={{ textAlign: "center" }}
              >
                {mergedSummary.runs} runs, {mergedSummary.coins} coins, and{" "}
                {mergedSummary.heldCoins} held coins are now in your account.
              </TelemetryText>
            </View>
            <Button
              variant="primary"
              fullWidth
              label={pendingRedirect ? "Continue" : "Continue to Home"}
              onPress={() => router.replace(resolvePostAuthHref())}
            />
          </View>
        ) : null}

        {viewState === "failure" ? (
          <View
            style={{
              alignItems: "center",
              gap: SPACING.md,
              paddingVertical: SPACING.sm,
            }}
          >
            <View
              style={{
                width: 64,
                height: 64,
                borderRadius: RADII.full,
                backgroundColor: COLORS.surface,
                borderWidth: 1,
                borderColor: COLORS.error,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <MaterialIcons name="error" size={32} color={COLORS.error} />
            </View>
            <View style={{ alignItems: "center", gap: SPACING.xs }}>
              <TelemetryText variant="headlineLg" color={COLORS.onElevated}>
                Could not merge progress
              </TelemetryText>
              <TelemetryText
                variant="bodySm"
                color={COLORS.textSecondary}
                style={{ textAlign: "center" }}
              >
                Your guest runs are still safe on this device. Try again or start fresh.
              </TelemetryText>
            </View>
            <View style={{ width: "100%", gap: SPACING.sm }}>
              <Button
                variant="primary"
                fullWidth
                loading={submitting}
                label="Try again"
                onPress={handleMerge}
              />
              {isOffline ? (
                <Button
                  variant="secondary"
                  fullWidth
                  loading={submitting}
                  label="Go back online & retry"
                  onPress={() => {
                    setOffline(false);
                    setTimeout(() => {
                      void handleMerge();
                    }, 0);
                  }}
                />
              ) : null}
              <Button
                variant="ghost"
                fullWidth
                label="Start fresh"
                onPress={() => setDiscardConfirmVisible(true)}
                style={{ backgroundColor: COLORS.surface }}
              />
            </View>
          </View>
        ) : null}
      </View>

      <ConfirmModal
        visible={discardConfirmVisible}
        title="Discard guest progress?"
        description={`This deletes ${summary.runs} run(s) and ${summary.heldCoins} held coins stored only on this device. This can't be undone.`}
        confirmLabel="Yes, discard"
        cancelLabel="Cancel"
        confirmVariant="danger"
        onConfirm={handleConfirmDiscardGuest}
        onCancel={() => setDiscardConfirmVisible(false)}
      />
    </ScreenContainer>
  );
}
