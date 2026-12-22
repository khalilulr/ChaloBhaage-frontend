import React from "react";
import { Pressable, TextInput, View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { Button, Card, TelemetryText } from "@/components";
import { COLORS, RADII, SPACING } from "@/theme/tokens";
import { RACE_STRINGS } from "./strings";

export interface JoinCardProps {
  code: string;
  codeLength: number;
  isLoading: boolean;
  isOffline: boolean;
  errorMessage: string | null;
  inputRef?: React.RefObject<React.ComponentRef<typeof TextInput> | null>;
  onChangeCode: (rawText: string) => void;
  onClearCode: () => void;
  onFindRoom: () => void;
}

export function JoinCard({
  code,
  codeLength,
  isLoading,
  isOffline,
  errorMessage,
  inputRef,
  onChangeCode,
  onClearCode,
  onFindRoom,
}: JoinCardProps) {
  const canSubmit = !isOffline && !isLoading && code.length === codeLength;

  return (
    <Card variant="surface" style={{ gap: SPACING.sm }}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <TelemetryText
          style={{
            fontFamily: "PlusJakartaSans_700Bold",
            fontSize: 17,
            color: COLORS.textPrimary,
          }}
        >
          {RACE_STRINGS.joinCardTitle}
        </TelemetryText>
        <TelemetryText
          style={{
            fontFamily: "PlusJakartaSans_600SemiBold",
            fontSize: 13,
            color: COLORS.textSecondary,
          }}
        >
          {code.length}/{codeLength}
        </TelemetryText>
      </View>

      <TelemetryText
        style={{
          fontFamily: "PlusJakartaSans_500Medium",
          fontSize: 13,
          color: COLORS.textSecondary,
        }}
      >
        {RACE_STRINGS.joinCardHint}
      </TelemetryText>

      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          borderRadius: RADII.md,
          backgroundColor: COLORS.canvas,
          borderWidth: 1,
          borderColor: errorMessage ? COLORS.error : COLORS.borderSubtle,
          paddingHorizontal: SPACING.md,
          minHeight: 52,
        }}
      >
        <MaterialIcons name="qr-code-2" size={20} color={COLORS.electricCyan} />
        <TextInput
          ref={inputRef}
          value={code}
          onChangeText={onChangeCode}
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={64}
          placeholder={"_".repeat(codeLength)}
          placeholderTextColor={COLORS.textMuted}
          returnKeyType="search"
          onSubmitEditing={() => {
            if (canSubmit) onFindRoom();
          }}
          accessibilityLabel="Race room invite code"
          style={{
            flex: 1,
            marginLeft: SPACING.sm,
            fontFamily: "BarlowCondensed_700Bold",
            fontSize: 22,
            letterSpacing: 3,
            color: COLORS.textPrimary,
            paddingVertical: SPACING.sm,
          }}
        />
        {code.length > 0 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Clear room code"
            onPress={onClearCode}
            style={{
              minWidth: 44,
              minHeight: 44,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <MaterialIcons name="close" size={18} color={COLORS.textSecondary} />
          </Pressable>
        ) : null}
      </View>

      {errorMessage ? (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: SPACING.xs,
            padding: SPACING.sm,
            borderRadius: RADII.md,
            backgroundColor: COLORS.elevated,
            borderWidth: 1,
            borderColor: COLORS.error,
          }}
        >
          <MaterialIcons name="error-outline" size={16} color={COLORS.error} />
          <TelemetryText
            style={{
              flex: 1,
              fontFamily: "PlusJakartaSans_600SemiBold",
              fontSize: 13,
              color: COLORS.error,
            }}
          >
            {errorMessage}
          </TelemetryText>
        </View>
      ) : null}

      <Button
        label={isLoading ? RACE_STRINGS.lookingUpCta : RACE_STRINGS.findRoomCta}
        variant="primary"
        loading={isLoading}
        disabled={!canSubmit}
        onPress={onFindRoom}
        accessibilityLabel="Find race room by invite code"
      />
    </Card>
  );
}
