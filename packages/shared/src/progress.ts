// Progress calculation helpers aligned with Pathly SRS v2.0 Section 5.2:
// - Progress percentage is based solely on required units.
// - Optional activities are excluded from the ratio and completion state.
// - Percentage uses floor rounding and is bounded to [0, 100].

export interface ProgressActivityInput {
  key?: string;
  isRequired: boolean;
  completed: boolean;
}

export interface ProgressSummary {
  completedRequired: number;
  totalRequired: number;
  completedOptional: number;
  totalOptional: number;
  percentage: number;
  isComplete: boolean;
}

/**
 * Returns `floor((completedRequired / totalRequired) * 100)` bounded to `[0, 100]`.
 * Returns `0` when `totalRequired <= 0`.
 */
export function calculateProgressPercentage(
  completedRequired: number,
  totalRequired: number,
): number {
  if (!Number.isFinite(totalRequired) || totalRequired <= 0) {
    return 0;
  }
  if (!Number.isFinite(completedRequired) || completedRequired <= 0) {
    return 0;
  }
  const boundedCompleted = Math.min(completedRequired, totalRequired);
  return Math.floor((boundedCompleted / totalRequired) * 100);
}

/**
 * Computes required-unit progress across a list of activities.
 * Optional activities (`isRequired: false`) are counted for display only and excluded
 * from `percentage` and `isComplete`.
 */
export function calculateProgress(activities: readonly ProgressActivityInput[]): ProgressSummary {
  let completedRequired = 0;
  let totalRequired = 0;
  let completedOptional = 0;
  let totalOptional = 0;

  for (const activity of activities) {
    if (activity.isRequired) {
      totalRequired += 1;
      if (activity.completed) {
        completedRequired += 1;
      }
    } else {
      totalOptional += 1;
      if (activity.completed) {
        completedOptional += 1;
      }
    }
  }

  const percentage = calculateProgressPercentage(completedRequired, totalRequired);
  const isComplete = totalRequired > 0 && completedRequired >= totalRequired;

  return {
    completedRequired,
    totalRequired,
    completedOptional,
    totalOptional,
    percentage,
    isComplete,
  };
}
