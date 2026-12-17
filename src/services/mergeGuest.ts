import type { ActivitySummary } from "../types/domain";

export interface MergeDedupeResult {
  mergedRuns: ActivitySummary[];
  addedRuns: ActivitySummary[];
  addedCount: number;
  skippedDuplicates: number;
}

/**
 * Idempotently merges guest runs into an existing list of account runs,
 * deduplicating by `run.id` so repeated retries or overlapping sign-ins
 * never produce duplicate activities.
 */
export function mergeRunsWithDedupe(
  guestRuns: readonly ActivitySummary[],
  existingAccountRuns: readonly ActivitySummary[]
): MergeDedupeResult {
  const seenIds = new Set(existingAccountRuns.map((item) => item.id));
  const addedRuns: ActivitySummary[] = [];
  let skippedDuplicates = 0;

  for (const run of guestRuns) {
    if (!run.id || seenIds.has(run.id)) {
      skippedDuplicates += 1;
      continue;
    }

    seenIds.add(run.id);
    addedRuns.push({
      ...run,
      source: "guest",
      synced: true,
      status: run.rewardReason === "speed_exceeded" ? "Review" : run.status || "Verified",
    });
  }

  return {
    mergedRuns: [...addedRuns, ...existingAccountRuns],
    addedRuns,
    addedCount: addedRuns.length,
    skippedDuplicates,
  };
}
