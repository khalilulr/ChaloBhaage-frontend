import React, { useMemo } from "react";
import { ActivityIndicator, RefreshControl, SectionList, View } from "react-native";
import { Button, Card, TelemetryText } from "@/components";
import { COLORS, SPACING } from "@/theme/tokens";
import { LedgerRow } from "./LedgerRow";
import { WALLET_STRINGS } from "./strings";
import type { WalletLedgerEntry } from "./types";
import { groupLedgerEntriesByDay } from "./walletLogic";
import { LedgerTabSkeleton } from "./WalletSkeletons";
import { WalletErrorCard } from "./WalletErrorCard";

export interface LedgerListProps {
  items: WalletLedgerEntry[];
  currency: string;
  isLoading: boolean;
  isError: boolean;
  errorMessage?: string | null;
  isRefetching: boolean;
  isFetchingNextPage: boolean;
  hasNextPage: boolean;
  isFetchNextPageError: boolean;
  headerComponent?: React.ReactElement | null;
  contentPaddingBottom: number;
  onRefresh: () => void;
  onRetry: () => void;
  onEndReached: () => void;
}

export function LedgerList({
  items,
  currency,
  isLoading,
  isError,
  errorMessage,
  isRefetching,
  isFetchingNextPage,
  hasNextPage,
  isFetchNextPageError,
  headerComponent,
  contentPaddingBottom,
  onRefresh,
  onRetry,
  onEndReached,
}: LedgerListProps) {
  const sections = useMemo(() => {
    return groupLedgerEntriesByDay(items).map((sec) => ({
      title: sec.title,
      key: sec.key,
      data: sec.items,
    }));
  }, [items]);

  return (
    <SectionList
      sections={isLoading || isError ? [] : sections}
      keyExtractor={(item) => item.id}
      showsVerticalScrollIndicator={false}
      stickySectionHeadersEnabled={false}
      onEndReachedThreshold={0.35}
      onEndReached={() => {
        if (hasNextPage && !isFetchingNextPage && !isFetchNextPageError) {
          onEndReached();
        }
      }}
      refreshControl={
        <RefreshControl
          refreshing={isRefetching}
          onRefresh={onRefresh}
          tintColor={COLORS.primary}
          colors={[COLORS.primary]}
        />
      }
      contentContainerStyle={{
        paddingHorizontal: SPACING.lg,
        paddingBottom: contentPaddingBottom,
        gap: SPACING.sm,
      }}
      ListHeaderComponent={headerComponent ?? undefined}
      renderSectionHeader={({ section }) => (
        <TelemetryText
          style={{
            fontFamily: "PlusJakartaSans_700Bold",
            fontSize: 13,
            color: COLORS.textSecondary,
            textTransform: "uppercase",
            letterSpacing: 0.6,
            paddingTop: SPACING.sm,
          }}
        >
          {section.title}
        </TelemetryText>
      )}
      renderItem={({ item }) => <LedgerRow entry={item} currency={currency} />}
      ListEmptyComponent={
        isLoading ? (
          <LedgerTabSkeleton />
        ) : isError ? (
          <WalletErrorCard
            title={WALLET_STRINGS.ledgerLoadErrorTitle}
            message={errorMessage}
            onRetry={onRetry}
          />
        ) : (
          <Card variant="surface" style={{ gap: SPACING.xs }}>
            <TelemetryText
              style={{
                fontFamily: "PlusJakartaSans_700Bold",
                fontSize: 16,
                color: COLORS.textPrimary,
              }}
            >
              {WALLET_STRINGS.ledgerEmptyTitle}
            </TelemetryText>
            <TelemetryText
              style={{
                fontFamily: "PlusJakartaSans_500Medium",
                fontSize: 14,
                color: COLORS.textSecondary,
              }}
            >
              {WALLET_STRINGS.ledgerEmptyBody}
            </TelemetryText>
          </Card>
        )
      }
      ListFooterComponent={
        isFetchingNextPage ? (
          <View style={{ paddingVertical: SPACING.md, alignItems: "center" }}>
            <ActivityIndicator size="small" color={COLORS.primary} />
          </View>
        ) : isFetchNextPageError ? (
          <Card variant="surface" style={{ gap: SPACING.sm, marginTop: SPACING.xs }}>
            <TelemetryText style={{ fontSize: 13, color: COLORS.error }}>
              Could not load more ledger entries.
            </TelemetryText>
            <Button label="Retry page" variant="secondary" onPress={onEndReached} />
          </Card>
        ) : undefined
      }
    />
  );
}
