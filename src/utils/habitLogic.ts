/**
 * Core habit tracking engine - Implements adaptive goal algorithms
 *
 * This module handles the intelligent adjustment of habit goals based on user performance:
 * - Automatically increases goals when users show consistent success
 * - Gracefully decreases goals when users struggle
 * - Uses local calendar dates (YYYY-MM-DD) to avoid UTC timezone drift
 * - Tracks streaks and calculates statistics accurately
 */

import { Habit, HabitCompletion, HabitStats } from "@/types/habit";

const MS_PER_DAY = 86_400_000;

/**
 * Format a Date object as YYYY-MM-DD in the user's local timezone.
 */
export function getLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Return a local YYYY-MM-DD date string offset by `daysOffset` from `baseDate`.
 */
export function getOffsetLocalDateString(daysOffset: number, baseDate: Date = new Date()): string {
  const d = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() + daysOffset);
  return getLocalDateString(d);
}

/**
 * Compute exact calendar-day difference (dateA - dateB) between two YYYY-MM-DD strings.
 * Uses UTC midnight of the calendar components so DST transitions never skew day counts.
 */
export function diffCalendarDays(dateA: string, dateB: string): number {
  const [yA, mA, dA] = dateA.split("-").map(Number);
  const [yB, mB, dB] = dateB.split("-").map(Number);
  const utcA = Date.UTC(yA, mA - 1, dA);
  const utcB = Date.UTC(yB, mB - 1, dB);
  return Math.round((utcA - utcB) / MS_PER_DAY);
}

/**
 * Adaptive Goal Algorithm
 * Shrinks goal when user struggles, grows when user succeeds.
 * Guarantees at least a ±1 step for small goals within [minGoal, maxGoal].
 */
export function applyAdaptiveGoal(habit: Habit, completed: boolean): Habit {
  const updatedHabit: Habit = {
    ...habit,
    adaptationCount: habit.adaptationCount ?? 0,
  };

  // Ensure currentGoal stays within valid bounds
  updatedHabit.currentGoal = Math.min(
    updatedHabit.maxGoal,
    Math.max(updatedHabit.minGoal, updatedHabit.currentGoal)
  );

  if (completed) {
    updatedHabit.successStreak += 1;
    updatedHabit.missedStreak = 0;

    if (updatedHabit.successStreak >= updatedHabit.growThreshold) {
      const scaledGoal = Math.round(updatedHabit.currentGoal * 1.1);
      const steppedGoal = Math.max(updatedHabit.currentGoal + 1, scaledGoal);
      const newGoal = Math.min(updatedHabit.maxGoal, steppedGoal);

      if (newGoal !== updatedHabit.currentGoal) {
        updatedHabit.currentGoal = newGoal;
        updatedHabit.successStreak = 0;
        updatedHabit.adaptationCount = (updatedHabit.adaptationCount ?? 0) + 1;
      }
    }
  } else {
    updatedHabit.missedStreak += 1;
    updatedHabit.successStreak = 0;

    if (updatedHabit.missedStreak >= updatedHabit.shrinkThreshold) {
      const scaledGoal = Math.round(updatedHabit.currentGoal * 0.8);
      const steppedGoal = Math.min(updatedHabit.currentGoal - 1, scaledGoal);
      const newGoal = Math.max(updatedHabit.minGoal, steppedGoal);

      if (newGoal !== updatedHabit.currentGoal) {
        updatedHabit.currentGoal = newGoal;
        updatedHabit.missedStreak = 0;
        updatedHabit.adaptationCount = (updatedHabit.adaptationCount ?? 0) + 1;
      }
    }
  }

  return updatedHabit;
}

/**
 * Calculate current and longest streaks from completions using local calendar dates.
 * - currentStreak is 0 whenever the latest completion is neither today nor yesterday.
 * - longestStreak is at least 1 whenever at least one completed entry exists.
 */
export function calculateStreaks(
  completions: HabitCompletion[],
  referenceDate: Date = new Date()
): {
  currentStreak: number;
  longestStreak: number;
} {
  const completedDates = Array.from(
    new Set(completions.filter((c) => c.completed).map((c) => c.date))
  ).sort((a, b) => b.localeCompare(a)); // newest YYYY-MM-DD first

  if (completedDates.length === 0) {
    return { currentStreak: 0, longestStreak: 0 };
  }

  const today = getLocalDateString(referenceDate);
  const yesterday = getOffsetLocalDateString(-1, referenceDate);

  // Current streak only counts if the newest completion is today or yesterday
  let currentStreak = 0;
  if (completedDates[0] === today || completedDates[0] === yesterday) {
    currentStreak = 1;
    for (let i = 1; i < completedDates.length; i++) {
      if (diffCalendarDays(completedDates[i - 1], completedDates[i]) === 1) {
        currentStreak++;
      } else {
        break;
      }
    }
  }

  // Longest streak across all historical completions
  let longestStreak = 1;
  let runningStreak = 1;
  for (let i = 1; i < completedDates.length; i++) {
    if (diffCalendarDays(completedDates[i - 1], completedDates[i]) === 1) {
      runningStreak++;
      longestStreak = Math.max(longestStreak, runningStreak);
    } else {
      runningStreak = 1;
    }
  }

  longestStreak = Math.max(longestStreak, currentStreak);

  return { currentStreak, longestStreak };
}

/**
 * Count goal adaptations safely without returning negative numbers,
 * accurately accounting for oscillations (e.g. 10 -> 12 -> 10).
 */
export function countHabitAdaptations(habit: Habit): number {
  if (typeof habit.adaptationCount === "number" && habit.adaptationCount >= 0) {
    return habit.adaptationCount;
  }

  if (habit.completions.length === 0) {
    return habit.currentGoal !== habit.baseGoal ? 1 : 0;
  }

  const chronological = [...habit.completions].sort((a, b) => a.date.localeCompare(b.date));
  let transitions = 0;
  for (let i = 1; i < chronological.length; i++) {
    if (chronological[i].goalAtTime !== chronological[i - 1].goalAtTime) {
      transitions++;
    }
  }
  if (chronological[chronological.length - 1].goalAtTime !== habit.currentGoal) {
    transitions++;
  }
  return transitions;
}

/**
 * Calculate comprehensive habit statistics
 */
export function calculateHabitStats(habit: Habit): HabitStats {
  const completions = habit.completions
    .filter((c) => c.completed)
    .sort((a, b) => a.date.localeCompare(b.date));
  const misses = habit.completions.filter((c) => !c.completed);
  const total = habit.completions.length;

  const successRate = total > 0 ? (completions.length / total) * 100 : 0;
  const adaptations = countHabitAdaptations(habit);

  const lastCompleted =
    completions.length > 0 ? completions[completions.length - 1].date : undefined;

  return {
    totalCompletions: completions.length,
    totalMisses: misses.length,
    successRate: Math.round(successRate),
    currentStreak: habit.currentStreak,
    longestStreak: habit.longestStreak,
    adaptations,
    lastCompleted,
  };
}

/**
 * Check if habit was completed today (in local timezone)
 */
export function isCompletedToday(habit: Habit, referenceDate: Date = new Date()): boolean {
  const today = getLocalDateString(referenceDate);
  return habit.completions.some((c) => c.date === today && c.completed);
}

/**
 * Get today's completion entry (if any, in local timezone)
 */
export function getTodayCompletion(
  habit: Habit,
  referenceDate: Date = new Date()
): HabitCompletion | undefined {
  const today = getLocalDateString(referenceDate);
  return habit.completions.find((c) => c.date === today);
}
