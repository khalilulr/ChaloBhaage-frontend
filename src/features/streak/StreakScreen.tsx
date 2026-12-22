import React, { useCallback, useEffect, useState } from "react";
import { BackHandler, Pressable, RefreshControl, ScrollView, View } from "react-native";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { MaterialIcons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button, Card, ScreenHeader, TelemetryText } from "@/components";
import { ROUTES } from "@/navigation/routes";
import { useAppStore } from "@/stores/useAppStore";
import { COLORS, MIN_TOUCH_TARGET, RADII, SPACING } from "@/theme/tokens";
import { FreezePicker } from "./FreezePicker";
import { FreezesCard } from "./FreezesCard";
import { FreezeSheet } from "./FreezeSheet";
import { StreakCalendar } from "./StreakCalendar";
import { StreakEmptyState } from "./StreakEmptyState";
import { StreakSkeleton } from "./StreakSkeleton";
import { StreakSummary } from "./StreakSummary";
import type { StreakCalendarDay, StreakDatasetMode } from "./types";
import { useStreak, useUseFreeze } from "./useStreak";

function resolveStreakDataset(raw?: string): StreakDatasetMode {
  if (
    raw === "streak12Missed" ||
    raw === "newUser" ||
    raw === "zeroFreezesMissed" ||
    raw === "threeFreezable" ||
    raw === "guest"
  ) {
    return raw;
  }
  return "live";
}

export function StreakScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ dataset?: string }>();
  const datasetMode = resolveStreakDataset(params.dataset);

  const openAuthGate = useAppStore((s) => s.openAuthGate);
  const [pickerVisible, setPickerVisible] = useState(false);

  const {
    streak,
    isGuest,
    isLoading,
    isRefetching,
    isError,
    error,
    isShowingOfflineCache,
    markReturningFromWallet,
    refetch,
  } = useStreak(datasetMode);

  const {
    attempt,
    isConfirming,
    beginAttemptForDate,
    clearAttemptSheet,
    clearProtectedBanner,
    confirmFreeze,
  } = useUseFreeze(datasetMode);

  const handleBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace(ROUTES.homeDashboard);
  }, [router]);

  // Cold-start deep link back safety: sheets handle their own BackHandler first.
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener("hardwareBackPress", () => {
        if (attempt.date || pickerVisible) {
          return false;
        }
        if (!router.canGoBack()) {
          router.replace(ROUTES.homeDashboard);
          return true;
        }
        return false;
      });
      return () => sub.remove();
    }, [attempt.date, pickerVisible, router])
  );

  // If confirming finished cleanly while picker was dismissed, keep focus scroll steady.
  useEffect(() => {
    if (attempt.date) {
      const timer = setTimeout(() => {
        setPickerVisible(false);
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [attempt.date]);

  const shopItemId = streak?.freezes.shopItemId;

  const handleOpenWalletShop = useCallback(() => {
    markReturningFromWallet();
    router.push({
      pathname: ROUTES.wallet,
      params: {
        tab: "shop",
        ...(shopItemId ? { item: shopItemId } : {}),
        from: "streak",
      },
    });
  }, [markReturningFromWallet, router, shopItemId]);

  const handleOpenSignIn = useCallback(() => {
    openAuthGate("Streak Freezes", { pathname: ROUTES.streak });
  }, [openAuthGate]);

  const handleStartRun = useCallback(() => {
    router.push(ROUTES.liveRunTracking);
  }, [router]);

  const handleCalendarDayPress = useCallback(
    (day: StreakCalendarDay) => {
      if (!day.canFreeze || isGuest || isShowingOfflineCache) return;
      if ((streak?.freezes.available ?? 0) <= 0) {
        handleOpenWalletShop();
        return;
      }
      beginAttemptForDate(day.date);
    },
    [
      beginAttemptForDate,
      handleOpenWalletShop,
      isGuest,
      isShowingOfflineCache,
      streak?.freezes.available,
    ]
  );

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.canvas }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: insets.top + SPACING.md,
          paddingHorizontal: SPACING.lg,
          paddingBottom: insets.bottom + 104,
          gap: SPACING.md,
        }}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => {
              void refetch();
            }}
            tintColor={COLORS.primary}
            colors={[COLORS.primary]}
          />
        }
      >
        <ScreenHeader title="Streak" showBack backLabel="Back" onBackPress={handleBack} />

        {isShowingOfflineCache ? (
          <View
            accessibilityRole="alert"
            style={{
              backgroundColor: "rgba(245, 158, 11, 0.14)",
              borderColor: "rgba(245, 158, 11, 0.45)",
              borderWidth: 1,
              borderRadius: RADII.md,
              paddingHorizontal: SPACING.md,
              paddingVertical: SPACING.sm,
            }}
          >
            <TelemetryText
              style={{
                fontFamily: "PlusJakartaSans_600SemiBold",
                fontSize: 13,
                color: COLORS.warning,
              }}
            >
              Offline - showing saved streak
            </TelemetryText>
          </View>
        ) : null}

        {attempt.protectedBanner ? (
          <Pressable
            onPress={clearProtectedBanner}
            accessibilityRole="button"
            accessibilityLabel={`${attempt.protectedBanner}, dismiss notice`}
            style={{
              minHeight: MIN_TOUCH_TARGET,
              backgroundColor: "rgba(0, 210, 255, 0.14)",
              borderColor: "rgba(0, 210, 255, 0.45)",
              borderWidth: 1,
              borderRadius: RADII.md,
              paddingHorizontal: SPACING.md,
              paddingVertical: SPACING.sm,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: SPACING.sm,
            }}
          >
            <TelemetryText
              style={{
                fontFamily: "PlusJakartaSans_600SemiBold",
                fontSize: 13,
                color: COLORS.electricCyan,
                flex: 1,
              }}
            >
              {attempt.protectedBanner}
            </TelemetryText>
            <MaterialIcons name="close" size={18} color={COLORS.electricCyan} />
          </Pressable>
        ) : null}

        {isLoading ? (
          <StreakSkeleton />
        ) : isError || !streak ? (
          <Card variant="surface" style={{ gap: SPACING.md, alignItems: "flex-start" }}>
            <TelemetryText
              style={{
                fontFamily: "PlusJakartaSans_700Bold",
                fontSize: 18,
                color: COLORS.textPrimary,
              }}
            >
              Could not load your streak
            </TelemetryText>
            <TelemetryText
              style={{
                fontFamily: "PlusJakartaSans_500Medium",
                fontSize: 14,
                lineHeight: 20,
                color: COLORS.textSecondary,
              }}
            >
              {error?.message ?? "Please check your connection and try again."}
            </TelemetryText>
            <Button
              label="Retry"
              variant="primary"
              onPress={() => {
                void refetch();
              }}
            />
          </Card>
        ) : (
          <>
            <StreakSummary
              currentStreakDays={streak.currentStreakDays}
              longestStreakDays={streak.longestStreakDays}
              week={streak.week}
            />

            {streak.currentStreakDays === 0 ? (
              <StreakEmptyState emptyCopy={streak.emptyStateCopy} onStartRun={handleStartRun} />
            ) : null}

            <StreakCalendar
              calendar={streak.calendar}
              timezone={streak.timezone}
              weekStartsOn={streak.weekStartsOn}
              calendarLeadingOffsetDays={streak.calendarLeadingOffsetDays}
              legend={streak.legend}
              onPressFreezableDay={handleCalendarDayPress}
            />

            <FreezesCard
              freezes={streak.freezes}
              isGuest={isGuest}
              isOffline={isShowingOfflineCache}
              onPressUseFreeze={(date) => beginAttemptForDate(date)}
              onPressMoreDates={() => setPickerVisible(true)}
              onPressBuyFreeze={handleOpenWalletShop}
              onPressSignIn={handleOpenSignIn}
            />
          </>
        )}
      </ScrollView>

      <FreezePicker
        visible={pickerVisible}
        dates={streak?.freezes.freezableDates ?? []}
        disabled={isShowingOfflineCache}
        onSelectDate={(selectedDate) => beginAttemptForDate(selectedDate)}
        onDismiss={() => setPickerVisible(false)}
      />

      <FreezeSheet
        date={attempt.date}
        availableFreezes={streak?.freezes.available ?? 0}
        priceCoins={streak?.freezes.price ?? 0}
        isConfirming={isConfirming}
        errorCode={attempt.errorCode}
        errorMessage={attempt.errorMessage}
        canRetrySameKey={attempt.canRetrySameKey}
        onConfirm={confirmFreeze}
        onDismiss={clearAttemptSheet}
        onPressBuyFreeze={handleOpenWalletShop}
        onPressSignIn={handleOpenSignIn}
      />
    </View>
  );
}
