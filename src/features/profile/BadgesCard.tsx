import React from "react";
import { Pressable, ScrollView, View } from "react-native";
import { Card, TelemetryText } from "@/components";
import { COLORS, MIN_TOUCH_TARGET, RADII, SPACING } from "@/theme/tokens";
import { BadgeTile } from "./BadgeTile";
import { formatLocaleNumber, shouldHideBadgeList } from "./profileLogic";
import type { ProfileBadge, ProfileBadgesSection } from "./types";

export interface BadgesCardProps {
  badges: ProfileBadgesSection | null;
  onSelectBadge: (badge: ProfileBadge) => void;
  onPressSeeAll: () => void;
  onPressEditFeatured: () => void;
}

export function BadgesCard({
  badges,
  onSelectBadge,
  onPressSeeAll,
  onPressEditFeatured,
}: BadgesCardProps) {
  if (!badges) {
    return null;
  }

  const hideFeatured = shouldHideBadgeList(badges.featured);
  const hideRecent = shouldHideBadgeList(badges.recent);
  const hideLocked = shouldHideBadgeList(badges.locked);
  const allEmpty = hideFeatured && hideRecent && hideLocked;

  return (
    <Card variant="surface" style={{ gap: SPACING.md }}>
      {/* Card Header */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: SPACING.sm,
        }}
      >
        <TelemetryText
          style={{
            fontFamily: "PlusJakartaSans_700Bold",
            fontSize: 17,
            color: COLORS.textPrimary,
          }}
        >
          Badges ({formatLocaleNumber(badges.earnedCount)} / {formatLocaleNumber(badges.totalCount)}
          )
        </TelemetryText>

        <Pressable
          onPress={onPressSeeAll}
          accessibilityRole="button"
          accessibilityLabel="See all badges"
          style={{
            minHeight: MIN_TOUCH_TARGET,
            justifyContent: "center",
            paddingHorizontal: SPACING.xs,
          }}
        >
          <TelemetryText
            style={{
              fontFamily: "PlusJakartaSans_700Bold",
              fontSize: 14,
              color: COLORS.primary,
            }}
          >
            See all
          </TelemetryText>
        </Pressable>
      </View>

      {allEmpty ? (
        <View
          style={{
            backgroundColor: COLORS.canvas,
            borderRadius: RADII.md,
            borderWidth: 1,
            borderColor: COLORS.borderSubtle,
            padding: SPACING.md,
          }}
        >
          <TelemetryText
            style={{
              fontFamily: "PlusJakartaSans_500Medium",
              fontSize: 13,
              lineHeight: 19,
              color: COLORS.textSecondary,
            }}
          >
            No badges available right now. Check back after your next activity.
          </TelemetryText>
        </View>
      ) : null}

      {/* Featured Section */}
      {!hideFeatured ? (
        <View style={{ gap: SPACING.xs }}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <TelemetryText
              style={{
                fontFamily: "PlusJakartaSans_600SemiBold",
                fontSize: 13,
                color: COLORS.textSecondary,
              }}
            >
              Featured ({badges.featured.length}/{badges.featuredLimit})
            </TelemetryText>
            <Pressable
              onPress={onPressEditFeatured}
              accessibilityRole="button"
              accessibilityLabel="Edit featured badges"
              style={{
                minHeight: MIN_TOUCH_TARGET,
                justifyContent: "center",
                paddingHorizontal: SPACING.xs,
              }}
            >
              <TelemetryText
                style={{
                  fontFamily: "PlusJakartaSans_600SemiBold",
                  fontSize: 13,
                  color: COLORS.electricCyan,
                }}
              >
                Edit
              </TelemetryText>
            </Pressable>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: SPACING.sm }}
          >
            {badges.featured.map((badge) => (
              <BadgeTile key={badge.id} badge={badge} onPress={onSelectBadge} />
            ))}
          </ScrollView>
        </View>
      ) : null}

      {/* Recently Earned Section */}
      {!hideRecent ? (
        <View style={{ gap: SPACING.xs }}>
          <TelemetryText
            style={{
              fontFamily: "PlusJakartaSans_600SemiBold",
              fontSize: 13,
              color: COLORS.textSecondary,
            }}
          >
            Recently earned
          </TelemetryText>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: SPACING.sm }}
          >
            {badges.recent.map((badge) => (
              <BadgeTile key={badge.id} badge={badge} onPress={onSelectBadge} />
            ))}
          </ScrollView>
        </View>
      ) : null}

      {/* Locked Section */}
      {!hideLocked ? (
        <View style={{ gap: SPACING.xs }}>
          <TelemetryText
            style={{
              fontFamily: "PlusJakartaSans_600SemiBold",
              fontSize: 13,
              color: COLORS.textSecondary,
            }}
          >
            Locked
          </TelemetryText>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: SPACING.sm }}
          >
            {badges.locked.map((badge) => (
              <BadgeTile key={badge.id} badge={badge} locked onPress={onSelectBadge} />
            ))}
          </ScrollView>
        </View>
      ) : null}
    </Card>
  );
}
