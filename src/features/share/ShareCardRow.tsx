import React, { useEffect, useState } from "react";
import { Pressable, Share, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import { MaterialIcons } from "@expo/vector-icons";
import { Card, TelemetryText } from "@/components";
import { COLORS, RADII, SPACING } from "@/theme/tokens";
import { CardThumbnail } from "./CardThumbnail";
import {
  formatShareCardDateLocale,
  getShareCardStatusPresentation,
  getShareCardTypeMeta,
  stripProtocolFromUrl,
} from "./shareLogic";
import { SHARE_STRINGS } from "./strings";
import type { ShareCardItem } from "./types";

export interface ShareCardRowProps {
  card: ShareCardItem;
  isOffline: boolean;
  onRevokePress: (card: ShareCardItem) => void;
}

export function ShareCardRow({ card, isOffline, onRevokePress }: ShareCardRowProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(t);
  }, [copied]);

  const typeMeta = getShareCardTypeMeta(card.type);
  const statusMeta = getShareCardStatusPresentation(card.status);
  const linkDisplay = stripProtocolFromUrl(card.url);
  const dateDisplay = formatShareCardDateLocale(card.date);

  const handleCopy = async () => {
    await Clipboard.setStringAsync(card.url);
    setCopied(true);
  };

  const handleShare = async () => {
    try {
      await Share.share({
        title: card.title,
        message: `${card.title} ${card.url}`.trim(),
        url: card.url,
      });
    } catch {
      // Dismissed by user.
    }
  };

  return (
    <Card variant="surface" style={{ gap: SPACING.sm }}>
      <View style={{ flexDirection: "row", alignItems: "flex-start", gap: SPACING.gap }}>
        <CardThumbnail
          typeLabel={typeMeta.label}
          distanceLabel={card.distanceLabel}
          points={card.routePreview.points}
          thumbnail={card.thumbnail}
        />

        <View style={{ flex: 1, minWidth: 0, gap: SPACING.xs }}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: SPACING.xs,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 6,
                flexWrap: "wrap",
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 4,
                  paddingHorizontal: SPACING.sm,
                  paddingVertical: 3,
                  borderRadius: RADII.full,
                  backgroundColor: COLORS.canvas,
                  borderWidth: 1,
                  borderColor: typeMeta.accentHex,
                }}
              >
                <MaterialIcons name={typeMeta.iconName} size={13} color={typeMeta.accentHex} />
                <TelemetryText
                  style={{
                    fontFamily: "PlusJakartaSans_700Bold",
                    fontSize: 13,
                    color: typeMeta.accentHex,
                  }}
                >
                  {typeMeta.label}
                </TelemetryText>
              </View>

              {!statusMeta.isActive ? (
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 4,
                    paddingHorizontal: SPACING.sm,
                    paddingVertical: 3,
                    borderRadius: RADII.full,
                    backgroundColor: COLORS.canvas,
                    borderWidth: 1,
                    borderColor: statusMeta.accentHex,
                  }}
                >
                  <MaterialIcons
                    name={statusMeta.iconName}
                    size={13}
                    color={statusMeta.accentHex}
                  />
                  <TelemetryText
                    style={{
                      fontFamily: "PlusJakartaSans_700Bold",
                      fontSize: 13,
                      color: statusMeta.accentHex,
                    }}
                  >
                    {statusMeta.label}
                  </TelemetryText>
                </View>
              ) : null}
            </View>

            <TelemetryText
              style={{
                fontFamily: "PlusJakartaSans_500Medium",
                fontSize: 13,
                color: COLORS.textSecondary,
              }}
            >
              {dateDisplay}
            </TelemetryText>
          </View>

          <TelemetryText
            numberOfLines={1}
            style={{
              fontFamily: "PlusJakartaSans_700Bold",
              fontSize: 17,
              color: COLORS.textPrimary,
            }}
          >
            {card.title}
          </TelemetryText>

          <TelemetryText
            numberOfLines={1}
            style={{
              fontFamily: "PlusJakartaSans_500Medium",
              fontSize: 13,
              color: COLORS.electricCyan,
            }}
          >
            {linkDisplay}
          </TelemetryText>
        </View>
      </View>

      <View
        style={{
          flexDirection: "row",
          gap: SPACING.xs,
          paddingTop: SPACING.sm,
          borderTopWidth: 1,
          borderTopColor: COLORS.borderSubtle,
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Copy link for ${card.title}`}
          onPress={() => void handleCopy()}
          style={{
            flex: 1,
            minHeight: 44,
            borderRadius: RADII.md,
            backgroundColor: COLORS.elevated,
            borderWidth: 1,
            borderColor: COLORS.borderSubtle,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: 6,
            paddingHorizontal: SPACING.xs,
          }}
        >
          <MaterialIcons
            name={copied ? "check" : "content-copy"}
            size={16}
            color={copied ? COLORS.success : COLORS.textPrimary}
          />
          <TelemetryText
            numberOfLines={1}
            style={{
              fontFamily: "PlusJakartaSans_600SemiBold",
              fontSize: 13,
              color: copied ? COLORS.success : COLORS.textPrimary,
            }}
          >
            {copied ? SHARE_STRINGS.copiedCta : SHARE_STRINGS.copyLinkCta}
          </TelemetryText>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Share ${card.title}`}
          onPress={() => void handleShare()}
          style={{
            flex: 1,
            minHeight: 44,
            borderRadius: RADII.md,
            backgroundColor: COLORS.elevated,
            borderWidth: 1,
            borderColor: COLORS.borderSubtle,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: 6,
            paddingHorizontal: SPACING.xs,
          }}
        >
          <MaterialIcons name="ios-share" size={16} color={COLORS.primary} />
          <TelemetryText
            numberOfLines={1}
            style={{
              fontFamily: "PlusJakartaSans_600SemiBold",
              fontSize: 13,
              color: COLORS.primary,
            }}
          >
            {SHARE_STRINGS.shareCta}
          </TelemetryText>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Revoke ${card.title}`}
          disabled={isOffline}
          onPress={() => onRevokePress(card)}
          style={{
            flex: 1,
            minHeight: 44,
            borderRadius: RADII.md,
            backgroundColor: COLORS.canvas,
            borderWidth: 1,
            borderColor: COLORS.borderSubtle,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: 6,
            paddingHorizontal: SPACING.xs,
            opacity: isOffline ? 0.4 : 1,
          }}
        >
          <MaterialIcons name="link-off" size={16} color={COLORS.error} />
          <TelemetryText
            numberOfLines={1}
            style={{
              fontFamily: "PlusJakartaSans_600SemiBold",
              fontSize: 13,
              color: COLORS.error,
            }}
          >
            {SHARE_STRINGS.revokeCta}
          </TelemetryText>
        </Pressable>
      </View>
    </Card>
  );
}
