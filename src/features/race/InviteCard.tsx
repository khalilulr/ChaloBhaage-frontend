import React, { useEffect, useState } from "react";
import { Share, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import { MaterialIcons } from "@expo/vector-icons";
import { Button, Card, TelemetryText } from "@/components";
import { COLORS, RADII, SPACING } from "@/theme/tokens";
import { formatJoinedRatio, formatOpenSlotsLabel } from "./raceLogic";
import { SlotsStepper } from "./SlotsStepper";
import { RACE_STRINGS } from "./strings";

export interface InviteCardProps {
  code: string;
  title: string;
  inviteLink: string;
  joined: number;
  slots: number;
  minConfigSlots: number;
  maxConfigSlots: number;
  isHost: boolean;
  isLocked: boolean;
  isUpdatingSlots: boolean;
  slotsErrorMessage?: string | null;
  onChangeSlots: (nextSlots: number) => void;
}

export function InviteCard({
  code,
  title,
  inviteLink,
  joined,
  slots,
  minConfigSlots,
  maxConfigSlots,
  isHost,
  isLocked,
  isUpdatingSlots,
  slotsErrorMessage,
  onChangeSlots,
}: InviteCardProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(t);
  }, [copied]);

  const handleCopy = async () => {
    await Clipboard.setStringAsync(code);
    setCopied(true);
  };

  const handleShare = async () => {
    try {
      await Share.share({
        message: `Join my ${title} on ChaloBhaage! Code: ${code} ${inviteLink}`.trim(),
        url: inviteLink,
      });
    } catch {
      // User dismissed share sheet.
    }
  };

  const openCount = Math.max(0, slots - joined);
  const minAllowed = Math.max(minConfigSlots, joined);

  return (
    <Card variant="surface" style={{ gap: SPACING.md }}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: SPACING.sm,
        }}
      >
        <View
          style={{
            paddingHorizontal: SPACING.sm,
            paddingVertical: 4,
            borderRadius: RADII.full,
            backgroundColor: COLORS.canvas,
            borderWidth: 1,
            borderColor: COLORS.borderSubtle,
          }}
        >
          <TelemetryText
            style={{
              fontFamily: "PlusJakartaSans_700Bold",
              fontSize: 13,
              color: COLORS.electricCyan,
            }}
          >
            {title}
          </TelemetryText>
        </View>

        <TelemetryText
          style={{
            fontFamily: "PlusJakartaSans_600SemiBold",
            fontSize: 13,
            color: COLORS.textSecondary,
          }}
        >
          {formatJoinedRatio(joined, slots)} · {formatOpenSlotsLabel(openCount)}
        </TelemetryText>
      </View>

      <View
        style={{
          paddingVertical: SPACING.sm,
          paddingHorizontal: SPACING.md,
          borderRadius: RADII.md,
          backgroundColor: COLORS.canvas,
          borderWidth: 1,
          borderColor: COLORS.borderSubtle,
          alignItems: "center",
        }}
      >
        <TelemetryText
          style={{
            fontFamily: "PlusJakartaSans_600SemiBold",
            fontSize: 13,
            color: COLORS.textSecondary,
          }}
        >
          INVITE CODE
        </TelemetryText>
        <TelemetryText
          selectable
          accessibilityLabel={`Invite code ${code}`}
          style={{
            fontFamily: "BarlowCondensed_800ExtraBold",
            fontSize: 36,
            lineHeight: 44,
            includeFontPadding: false,
            letterSpacing: 4,
            color: COLORS.primary,
          }}
        >
          {code}
        </TelemetryText>
      </View>

      <View style={{ flexDirection: "row", gap: SPACING.sm }}>
        <View style={{ flex: 1 }}>
          <Button
            label={copied ? RACE_STRINGS.lobbyCopiedCta : RACE_STRINGS.lobbyCopyCta}
            variant="secondary"
            onPress={() => void handleCopy()}
            leftIcon={
              <MaterialIcons
                name={copied ? "check" : "content-copy"}
                size={18}
                color={copied ? COLORS.success : COLORS.textPrimary}
              />
            }
            accessibilityLabel={`Copy invite code ${code}`}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Button
            label={RACE_STRINGS.lobbyShareCta}
            variant="secondary"
            onPress={() => void handleShare()}
            leftIcon={<MaterialIcons name="share" size={18} color={COLORS.textPrimary} />}
            accessibilityLabel={`Share invite link for ${code}`}
          />
        </View>
      </View>

      {isHost && !isLocked ? (
        <View
          style={{
            paddingTop: SPACING.sm,
            borderTopWidth: 1,
            borderTopColor: COLORS.borderSubtle,
          }}
        >
          <SlotsStepper
            label="Lobby Slots"
            value={slots}
            minAllowed={minAllowed}
            maxAllowed={maxConfigSlots}
            isBusy={isUpdatingSlots}
            errorText={slotsErrorMessage}
            onChange={onChangeSlots}
          />
        </View>
      ) : null}
    </Card>
  );
}
