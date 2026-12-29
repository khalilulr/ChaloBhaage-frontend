import React, { useEffect, useRef, useState } from "react";
import { Share, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import { MaterialIcons } from "@expo/vector-icons";
import { Button, Card, TelemetryText } from "@/components";
import { COLORS, FONT_FAMILIES, RADII, SPACING } from "@/theme/tokens";
import { stripProtocolFromUrl } from "./shareLogic";
import { SHARE_STRINGS } from "./strings";
import type { MappedShareError, ShareCardItem } from "./types";

export interface CreateActionsProps {
  createdCard: ShareCardItem | null;
  isPending: boolean;
  createDisabled: boolean;
  disabledHint: string | null;
  error: MappedShareError | null;
  onCreate: () => void;
  onViewMyCards: () => void;
  onSignIn: () => void;
  onBuyTheme: (shopItemId: string) => void;
}

export function CreateActions({
  createdCard,
  isPending,
  createDisabled,
  disabledHint,
  error,
  onCreate,
  onViewMyCards,
  onSignIn,
  onBuyTheme,
}: CreateActionsProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCopy = async () => {
    if (!createdCard?.url) return;
    await Clipboard.setStringAsync(createdCard.url);
    setCopied(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setCopied(false);
    }, 1500);
  };

  const handleShare = async () => {
    if (!createdCard?.url) return;
    await Share.share({
      title: createdCard.title,
      message: `${createdCard.title} ${createdCard.url}`,
      url: createdCard.url,
    });
  };

  if (createdCard) {
    const displayUrl = stripProtocolFromUrl(createdCard.url);
    return (
      <Card
        variant="surface"
        borderColor={`${COLORS.success}66`}
        padding={SPACING.md}
        style={{
          backgroundColor: `${COLORS.success}12`,
          gap: SPACING.sm,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.xs }}>
          <MaterialIcons name="check-circle" size={20} color={COLORS.success} />
          <View style={{ flex: 1 }}>
            <TelemetryText
              variant="bodyMd"
              color={COLORS.textPrimary}
              style={{ fontFamily: FONT_FAMILIES.headlineBold, fontSize: 15 }}
            >
              {SHARE_STRINGS.createSuccessTitle}
            </TelemetryText>
            {createdCard.existing ? (
              <TelemetryText variant="bodySm" color={COLORS.textSecondary} style={{ fontSize: 13 }}>
                An active card with these options already exists.
              </TelemetryText>
            ) : null}
          </View>
        </View>

        <View
          style={{
            backgroundColor: COLORS.surface,
            borderRadius: RADII.sm,
            borderWidth: 1,
            borderColor: COLORS.borderSubtle,
            paddingHorizontal: SPACING.sm,
            paddingVertical: SPACING.xs,
          }}
        >
          <TelemetryText
            variant="bodySm"
            color={COLORS.electricCyan}
            numberOfLines={1}
            style={{ fontSize: 13 }}
          >
            {displayUrl}
          </TelemetryText>
        </View>

        <View style={{ flexDirection: "row", gap: SPACING.sm }}>
          <Button
            label={SHARE_STRINGS.shareCta}
            variant="primary"
            leftIcon={<MaterialIcons name="share" size={18} color={COLORS.onPrimary} />}
            onPress={() => void handleShare()}
            style={{ flex: 1 }}
            accessibilityLabel={`Share ${createdCard.title}`}
          />
          <Button
            label={copied ? SHARE_STRINGS.copiedCta : SHARE_STRINGS.copyLinkCta}
            variant="secondary"
            leftIcon={
              <MaterialIcons
                name={copied ? "check" : "content-copy"}
                size={18}
                color={COLORS.textPrimary}
              />
            }
            onPress={() => void handleCopy()}
            style={{ flex: 1 }}
            accessibilityLabel={copied ? "Link copied" : `Copy link for ${createdCard.title}`}
          />
        </View>

        <Button
          label={SHARE_STRINGS.viewMyCardsCta}
          variant="ghost"
          fullWidth
          onPress={onViewMyCards}
          accessibilityLabel={SHARE_STRINGS.viewMyCardsCta}
        />
      </Card>
    );
  }

  return (
    <View style={{ gap: SPACING.sm }}>
      {error ? (
        <Card
          variant="surface"
          borderColor={`${COLORS.error}66`}
          padding={SPACING.md}
          style={{
            backgroundColor: `${COLORS.error}14`,
            gap: SPACING.sm,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "flex-start", gap: SPACING.xs }}>
            <MaterialIcons name="error-outline" size={20} color={COLORS.error} />
            <TelemetryText
              variant="bodyMd"
              color={COLORS.textPrimary}
              style={{ fontSize: 14, flex: 1 }}
            >
              {error.message}
            </TelemetryText>
          </View>

          {error.requiresSignIn ? (
            <Button
              label={SHARE_STRINGS.guestSignInCta}
              variant="primary"
              fullWidth
              onPress={onSignIn}
            />
          ) : error.code === "THEME_NOT_OWNED" && error.shopItemId ? (
            <Button
              label={
                error.themePrice !== null
                  ? `${SHARE_STRINGS.buyInWalletCta} · ${error.themePrice} coins`
                  : SHARE_STRINGS.buyInWalletCta
              }
              variant="primary"
              fullWidth
              onPress={() => onBuyTheme(error.shopItemId ?? "")}
            />
          ) : error.retryWithSameKey || error.shouldRegenerateKey ? (
            <Button
              label={SHARE_STRINGS.tryAgainCta}
              variant="secondary"
              fullWidth
              loading={isPending}
              disabled={isPending || createDisabled}
              onPress={onCreate}
            />
          ) : null}
        </Card>
      ) : null}

      <Button
        label={isPending ? SHARE_STRINGS.creatingCta : SHARE_STRINGS.createButtonCta}
        variant="primary"
        fullWidth
        loading={isPending}
        disabled={isPending || createDisabled}
        onPress={onCreate}
        accessibilityLabel={SHARE_STRINGS.createButtonCta}
      />

      {disabledHint ? (
        <TelemetryText
          variant="bodySm"
          color={COLORS.textSecondary}
          style={{ fontSize: 13, textAlign: "center" }}
        >
          {disabledHint}
        </TelemetryText>
      ) : null}
    </View>
  );
}
