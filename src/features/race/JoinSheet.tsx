import React, { useEffect, useRef, useState } from "react";
import { Pressable, TextInput, View } from "react-native";
import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { MaterialIcons } from "@expo/vector-icons";
import { AppBottomSheet, Button, TelemetryText } from "@/components";
import { COLORS, RADII, SPACING } from "@/theme/tokens";
import { formatJoinedRatio, getLookupBlockedMessage } from "./raceLogic";
import { RACE_STRINGS } from "./strings";
import type { MappedRaceError, RoomConfig, RoomLookupResult, RoomRunner } from "./types";

export interface JoinSheetProps {
  visible: boolean;
  lookup: RoomLookupResult | null;
  config: RoomConfig | null;
  defaultRunnerName: string;
  isJoining: boolean;
  joinError: MappedRaceError | null;
  onJoin: (params: { runnerName: string; acceptNoticeVersion: string }) => void;
  onReadNotice: () => void;
  onResumeLobby: (roomId: string) => void;
  onDismiss: () => void;
}

export function JoinSheet({
  visible,
  lookup,
  config,
  defaultRunnerName,
  isJoining,
  joinError,
  onJoin,
  onReadNotice,
  onResumeLobby,
  onDismiss,
}: JoinSheetProps) {
  const sheetRef = useRef<BottomSheetModal>(null);
  const wasPresentedRef = useRef(false);
  const runnerNameInputRef = useRef<React.ComponentRef<typeof TextInput> | null>(null);

  const [runnerName, setRunnerName] = useState("");
  const [noticeAccepted, setNoticeAccepted] = useState(false);

  const minName = config?.runnerName.min ?? 1;
  const maxName = config?.runnerName.max ?? 24;
  const noticeVersion = config?.notice.version ?? "v1";

  useEffect(() => {
    if (visible && lookup) {
      wasPresentedRef.current = true;
      sheetRef.current?.present();
      const t = setTimeout(() => {
        setRunnerName(defaultRunnerName.slice(0, maxName));
        setNoticeAccepted(false);
      }, 0);
      return () => clearTimeout(t);
    } else if (wasPresentedRef.current) {
      wasPresentedRef.current = false;
      sheetRef.current?.dismiss();
    }
  }, [defaultRunnerName, lookup, maxName, visible]);

  useEffect(() => {
    if (joinError?.focusField === "runnerName") {
      runnerNameInputRef.current?.focus();
    }
  }, [joinError]);

  const trimmedName = runnerName.trim();
  const isNameValid = trimmedName.length >= minName && trimmedName.length <= maxName;
  const canJoinSubmit = Boolean(lookup?.joinable && isNameValid && noticeAccepted && !isJoining);

  return (
    <AppBottomSheet
      sheetRef={sheetRef}
      title={lookup ? `ROOM FOUND · ${lookup.code}` : "Room Lookup"}
      preventClose={isJoining}
      onDismiss={() => {
        wasPresentedRef.current = false;
        onDismiss();
      }}
    >
      {lookup ? (
        <View style={{ gap: SPACING.md }}>
          <View
            style={{
              padding: SPACING.md,
              borderRadius: RADII.lg,
              backgroundColor: COLORS.surface,
              borderWidth: 1,
              borderColor: COLORS.borderSubtle,
              gap: SPACING.xs,
            }}
          >
            <TelemetryText
              style={{
                fontFamily: "PlusJakartaSans_700Bold",
                fontSize: 18,
                color: COLORS.textPrimary,
              }}
            >
              {lookup.title}
            </TelemetryText>
            <TelemetryText
              style={{
                fontFamily: "PlusJakartaSans_500Medium",
                fontSize: 14,
                color: COLORS.textSecondary,
              }}
            >
              Host: {lookup.hostDisplayName}
            </TelemetryText>

            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                flexWrap: "wrap",
                gap: SPACING.sm,
                marginTop: SPACING.xs,
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 6,
                  paddingHorizontal: SPACING.sm,
                  paddingVertical: 4,
                  borderRadius: RADII.full,
                  backgroundColor: COLORS.canvas,
                  borderWidth: 1,
                  borderColor: COLORS.borderSubtle,
                }}
              >
                <MaterialIcons name="group" size={14} color={COLORS.primary} />
                <TelemetryText
                  style={{
                    fontFamily: "PlusJakartaSans_600SemiBold",
                    fontSize: 13,
                    color: COLORS.textPrimary,
                  }}
                >
                  {formatJoinedRatio(lookup.joined, lookup.slots)}
                </TelemetryText>
              </View>

              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 6,
                  paddingHorizontal: SPACING.sm,
                  paddingVertical: 4,
                  borderRadius: RADII.full,
                  backgroundColor: COLORS.canvas,
                  borderWidth: 1,
                  borderColor: lookup.livePositions ? COLORS.success : COLORS.warning,
                }}
              >
                <MaterialIcons
                  name={lookup.livePositions ? "gps-fixed" : "scoreboard"}
                  size={14}
                  color={lookup.livePositions ? COLORS.success : COLORS.warning}
                />
                <TelemetryText
                  style={{
                    fontFamily: "PlusJakartaSans_600SemiBold",
                    fontSize: 13,
                    color: lookup.livePositions ? COLORS.success : COLORS.warning,
                  }}
                >
                  {lookup.livePositions ? "Live positions" : "Results only"}
                </TelemetryText>
              </View>
            </View>
          </View>

          {!lookup.joinable ? (
            <View style={{ gap: SPACING.md }}>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: SPACING.sm,
                  padding: SPACING.md,
                  borderRadius: RADII.lg,
                  backgroundColor: COLORS.surface,
                  borderWidth: 1,
                  borderColor: COLORS.warning,
                }}
              >
                <MaterialIcons name="lock-clock" size={20} color={COLORS.warning} />
                <TelemetryText
                  style={{
                    flex: 1,
                    fontFamily: "PlusJakartaSans_600SemiBold",
                    fontSize: 14,
                    color: COLORS.textPrimary,
                  }}
                >
                  {getLookupBlockedMessage(lookup.status, lookup.cannotJoinReason)}
                </TelemetryText>
              </View>
              <Button label="Close" variant="secondary" onPress={onDismiss} />
            </View>
          ) : (
            <View style={{ gap: SPACING.md }}>
              <View style={{ gap: SPACING.xs }}>
                <TelemetryText
                  style={{
                    fontFamily: "PlusJakartaSans_600SemiBold",
                    fontSize: 14,
                    color: COLORS.textPrimary,
                  }}
                >
                  Runner Name ({minName}-{maxName} chars)
                </TelemetryText>
                <TextInput
                  ref={runnerNameInputRef}
                  value={runnerName}
                  onChangeText={setRunnerName}
                  maxLength={maxName}
                  placeholder="Enter your display name"
                  placeholderTextColor={COLORS.textMuted}
                  editable={!isJoining}
                  accessibilityLabel="Runner name"
                  style={{
                    minHeight: 48,
                    borderRadius: RADII.md,
                    backgroundColor: COLORS.canvas,
                    borderWidth: 1,
                    borderColor:
                      joinError?.focusField === "runnerName" ? COLORS.error : COLORS.borderSubtle,
                    paddingHorizontal: SPACING.md,
                    fontFamily: "PlusJakartaSans_600SemiBold",
                    fontSize: 15,
                    color: COLORS.textPrimary,
                  }}
                />
              </View>

              <View
                style={{
                  padding: SPACING.sm,
                  borderRadius: RADII.md,
                  backgroundColor: COLORS.surface,
                  borderWidth: 1,
                  borderColor: COLORS.borderSubtle,
                  gap: SPACING.xs,
                }}
              >
                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: noticeAccepted }}
                  accessibilityLabel={`Accept ${config?.notice.title ?? "Fair-Play Notice"}`}
                  disabled={isJoining}
                  onPress={() => setNoticeAccepted((prev) => !prev)}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: SPACING.sm,
                    minHeight: 44,
                  }}
                >
                  <MaterialIcons
                    name={noticeAccepted ? "check-box" : "check-box-outline-blank"}
                    size={22}
                    color={noticeAccepted ? COLORS.primary : COLORS.textSecondary}
                  />
                  <TelemetryText
                    style={{
                      flex: 1,
                      fontFamily: "PlusJakartaSans_500Medium",
                      fontSize: 14,
                      color: COLORS.textPrimary,
                    }}
                  >
                    I accept {config?.notice.title ?? `Notice ${noticeVersion}`} ({noticeVersion})
                  </TelemetryText>
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Read fair-play notice"
                  onPress={onReadNotice}
                  style={{
                    alignSelf: "flex-start",
                    minHeight: 44,
                    justifyContent: "center",
                    paddingHorizontal: SPACING.xs,
                  }}
                >
                  <TelemetryText
                    style={{
                      fontFamily: "PlusJakartaSans_600SemiBold",
                      fontSize: 13,
                      color: COLORS.electricCyan,
                      textDecorationLine: "underline",
                    }}
                  >
                    {RACE_STRINGS.createReadNoticeCta}
                  </TelemetryText>
                </Pressable>
              </View>

              {joinError ? (
                <View
                  style={{
                    gap: SPACING.sm,
                    padding: SPACING.sm,
                    borderRadius: RADII.md,
                    backgroundColor: COLORS.surface,
                    borderWidth: 1,
                    borderColor: COLORS.error,
                  }}
                >
                  <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.xs }}>
                    <MaterialIcons name="error-outline" size={18} color={COLORS.error} />
                    <TelemetryText
                      style={{
                        flex: 1,
                        fontFamily: "PlusJakartaSans_600SemiBold",
                        fontSize: 13,
                        color: COLORS.error,
                      }}
                    >
                      {joinError.message}
                    </TelemetryText>
                  </View>
                  {joinError.code === "ALREADY_IN_ROOM" && joinError.resumeRoomId ? (
                    <Button
                      label={RACE_STRINGS.resumeLobbyCta}
                      variant="secondary"
                      onPress={() => onResumeLobby(joinError.resumeRoomId as string)}
                    />
                  ) : null}
                </View>
              ) : null}

              <Button
                label="Join lobby"
                variant="primary"
                loading={isJoining}
                disabled={!canJoinSubmit}
                onPress={() =>
                  onJoin({
                    runnerName: trimmedName,
                    acceptNoticeVersion: noticeVersion,
                  })
                }
              />
            </View>
          )}
        </View>
      ) : null}
    </AppBottomSheet>
  );
}

export type _UnusedKeepRoomRunnerType = RoomRunner;
