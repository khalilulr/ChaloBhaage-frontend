import React, { useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialIcons } from "@expo/vector-icons";
import { Button, Card, ScreenHeader, TelemetryText } from "@/components";
import { buildHref, ROUTES } from "@/navigation/routes";
import { useAppStore } from "@/stores/useAppStore";
import { COLORS, RADII, SPACING } from "@/theme/tokens";
import { NoticeSheet } from "./NoticeSheet";
import { resolvePrefilledCreateParams } from "./raceLogic";
import { RaceErrorCard } from "./RaceErrorCard";
import { RaceHubSkeleton } from "./RaceSkeletons";
import { RaceTypeSwitch } from "./RaceTypeSwitch";
import { SlotsStepper } from "./SlotsStepper";
import { RACE_STRINGS } from "./strings";
import { TargetPicker } from "./TargetPicker";
import type { RaceTypeConfig } from "./types";
import { useCreateRoom, useRoomConfig } from "./useRace";

export function CreateRoomScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{
    raceType?: string;
    target?: string;
    slots?: string;
  }>();

  const hasHydrated = useAppStore((s) => s.hasHydrated);
  const isAuthenticated = useAppStore((s) => s.isAuthenticated);
  const isGuestMode = useAppStore((s) => s.isGuestMode);
  const isOffline = useAppStore((s) => s.isOffline);
  const userDisplayName = useAppStore((s) => s.userDisplayName);
  const openAuthGate = useAppStore((s) => s.openAuthGate);

  const isGuest = !isAuthenticated || isGuestMode;
  const didRedirectGuestRef = useRef(false);

  // Guests cannot reach Create Race Room -> redirect to Hub with sign-in prompt.
  useEffect(() => {
    if (!hasHydrated) return;
    if (isGuest && !didRedirectGuestRef.current) {
      didRedirectGuestRef.current = true;
      openAuthGate("Create Race Room", { pathname: ROUTES.createRaceRoom });
      router.replace(ROUTES.raceArenaHub);
    }
  }, [hasHydrated, isGuest, openAuthGate, router]);

  const configQuery = useRoomConfig("live");
  const createMutation = useCreateRoom("live");
  const { refetch: refetchConfig } = configQuery;

  const [selectedType, setSelectedType] = useState<string>("");
  const [targetValue, setTargetValue] = useState<number>(5);
  const [isCustomTarget, setIsCustomTarget] = useState(false);
  const [slots, setSlots] = useState<number>(6);
  const [isNoticeVisible, setIsNoticeVisible] = useState(false);
  const initializedRef = useRef(false);

  useEffect(() => {
    if (!configQuery.data || initializedRef.current) return;
    initializedRef.current = true;
    const prefilled = resolvePrefilledCreateParams(configQuery.data, params);
    setSelectedType(prefilled.raceType);
    setTargetValue(prefilled.target);
    setIsCustomTarget(prefilled.isCustomTarget);
    setSlots(prefilled.slots);
  }, [configQuery.data, params]);

  if (!hasHydrated || isGuest) {
    return <View style={{ flex: 1, backgroundColor: COLORS.canvas }} />;
  }

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace(ROUTES.raceArenaHub);
  };

  const config = configQuery.data;
  const activeTypeConfig: RaceTypeConfig | null =
    config?.raceTypes.find((rt) => rt.type === selectedType) ?? config?.raceTypes[0] ?? null;

  const handleSelectType = (rt: RaceTypeConfig) => {
    setSelectedType(rt.type);
    setTargetValue(rt.defaultTarget);
    setIsCustomTarget(false);
    createMutation.resetAttempt();
  };

  const handleCreateSubmit = async () => {
    if (!config || !activeTypeConfig || isOffline || createMutation.isPending) return;
    const created = await createMutation.submitCreate({
      raceType: activeTypeConfig.type,
      target: targetValue,
      slots,
      acceptNoticeVersion: config.notice.version,
      ...(userDisplayName && userDisplayName.trim() !== "Guest"
        ? { hostName: userDisplayName.trim() }
        : {}),
    });
    if (created) {
      // Replace Create in the stack so Back from Lobby returns to Hub.
      router.replace(
        buildHref(ROUTES.raceLobby, {
          roomId: created.roomId,
          code: created.code,
          role: "host",
        })
      );
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.canvas }}>
      <View
        style={{
          paddingTop: insets.top + SPACING.md,
          paddingHorizontal: SPACING.lg,
          paddingBottom: SPACING.xs,
        }}
      >
        <ScreenHeader title={RACE_STRINGS.createTitle} onBackPress={handleBack} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: SPACING.lg,
          paddingBottom: Math.max(SPACING.xl, insets.bottom + 96),
          gap: SPACING.md,
        }}
      >
        {isOffline ? (
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: SPACING.sm,
              padding: SPACING.sm,
              borderRadius: RADII.md,
              backgroundColor: COLORS.surface,
              borderWidth: 1,
              borderColor: COLORS.warning,
            }}
          >
            <MaterialIcons name="cloud-off" size={18} color={COLORS.warning} />
            <TelemetryText
              style={{
                flex: 1,
                fontFamily: "PlusJakartaSans_600SemiBold",
                fontSize: 13,
                color: COLORS.warning,
              }}
            >
              {RACE_STRINGS.hubOfflineBanner}
            </TelemetryText>
          </View>
        ) : null}

        {configQuery.isLoading ? (
          <RaceHubSkeleton />
        ) : configQuery.isError || !config || !activeTypeConfig ? (
          <RaceErrorCard
            title="Could not load room options"
            message={configQuery.error?.message}
            onRetry={() => void refetchConfig()}
          />
        ) : (
          <>
            <RaceTypeSwitch
              raceTypes={config.raceTypes}
              selectedType={activeTypeConfig.type}
              onSelectType={handleSelectType}
            />

            <TargetPicker
              raceType={activeTypeConfig}
              selectedTarget={targetValue}
              isCustomMode={isCustomTarget}
              onSelectPreset={(val) => {
                setIsCustomTarget(false);
                setTargetValue(val);
                createMutation.resetAttempt();
              }}
              onSelectCustomMode={() => {
                setIsCustomTarget(true);
                setTargetValue(activeTypeConfig.custom.default);
                createMutation.resetAttempt();
              }}
              onChangeCustomTarget={(val) => {
                setTargetValue(val);
                createMutation.resetAttempt();
              }}
            />

            <Card variant="surface" style={{ gap: SPACING.sm }}>
              <SlotsStepper
                label={RACE_STRINGS.createSlotsTitle}
                hintText={RACE_STRINGS.createSlotsHint}
                value={slots}
                minAllowed={config.slots.min}
                maxAllowed={config.slots.max}
                isBusy={createMutation.isPending}
                onChange={(nextSlots) => {
                  setSlots(nextSlots);
                  createMutation.resetAttempt();
                }}
              />
            </Card>

            <Card variant="surface" style={{ gap: SPACING.xs }}>
              <View style={{ flexDirection: "row", alignItems: "flex-start", gap: SPACING.sm }}>
                <MaterialIcons name="gps-fixed" size={18} color={COLORS.success} />
                <TelemetryText
                  style={{
                    flex: 1,
                    fontFamily: "PlusJakartaSans_500Medium",
                    fontSize: 13,
                    lineHeight: 19,
                    color: COLORS.textSecondary,
                  }}
                >
                  {config.liveModeText}
                </TelemetryText>
              </View>
            </Card>

            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                flexWrap: "wrap",
                gap: SPACING.xs,
                paddingHorizontal: SPACING.xs,
              }}
            >
              <TelemetryText
                style={{
                  fontFamily: "PlusJakartaSans_500Medium",
                  fontSize: 13,
                  color: COLORS.textSecondary,
                }}
              >
                {RACE_STRINGS.createAcceptNoticePrefix}
              </TelemetryText>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Read notice ${config.notice.version}`}
                onPress={() => setIsNoticeVisible(true)}
                style={{ minHeight: 44, justifyContent: "center" }}
              >
                <TelemetryText
                  style={{
                    fontFamily: "PlusJakartaSans_700Bold",
                    fontSize: 13,
                    color: COLORS.electricCyan,
                    textDecorationLine: "underline",
                  }}
                >
                  {RACE_STRINGS.createReadNoticeCta} {config.notice.version}
                </TelemetryText>
              </Pressable>
            </View>

            {createMutation.error ? (
              <Card
                variant="surface"
                style={{
                  borderColor: COLORS.error,
                  gap: SPACING.sm,
                }}
              >
                <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm }}>
                  <MaterialIcons name="error-outline" size={18} color={COLORS.error} />
                  <TelemetryText
                    style={{
                      flex: 1,
                      fontFamily: "PlusJakartaSans_600SemiBold",
                      fontSize: 13,
                      color: COLORS.error,
                    }}
                  >
                    {createMutation.error.message}
                  </TelemetryText>
                </View>

                {createMutation.error.code === "ALREADY_IN_ROOM" &&
                createMutation.error.resumeRoomId ? (
                  <Button
                    label={RACE_STRINGS.resumeLobbyCta}
                    variant="secondary"
                    onPress={() =>
                      router.replace(
                        buildHref(ROUTES.raceLobby, {
                          roomId: createMutation.error?.resumeRoomId as string,
                        })
                      )
                    }
                  />
                ) : createMutation.error.requiresSignIn ? (
                  <Button
                    label="Sign in"
                    variant="secondary"
                    onPress={() =>
                      openAuthGate("Create Race Room", { pathname: ROUTES.createRaceRoom })
                    }
                  />
                ) : createMutation.error.retryWithSameKey ||
                  createMutation.error.shouldRegenerateKey ? (
                  <Button
                    label={RACE_STRINGS.tryAgainCta}
                    variant="secondary"
                    onPress={() => void handleCreateSubmit()}
                  />
                ) : null}
              </Card>
            ) : null}

            <Button
              label={
                createMutation.isPending ? RACE_STRINGS.creatingCta : RACE_STRINGS.createSubmitCta
              }
              variant="primary"
              loading={createMutation.isPending}
              disabled={isOffline || createMutation.isPending}
              onPress={() => void handleCreateSubmit()}
            />
          </>
        )}
      </ScrollView>

      <NoticeSheet
        visible={isNoticeVisible}
        notice={configQuery.data?.notice ?? null}
        liveModeText={configQuery.data?.liveModeText}
        onDismiss={() => setIsNoticeVisible(false)}
      />
    </View>
  );
}
