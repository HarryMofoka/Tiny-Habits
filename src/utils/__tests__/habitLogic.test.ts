import { describe, it, expect } from "vitest";
import {
  applyAdaptiveGoal,
  calculateHabitStats,
  calculateStreaks,
  countHabitAdaptations,
  diffCalendarDays,
  getLocalDateString,
  getOffsetLocalDateString,
  getTodayCompletion,
  isCompletedToday,
} from "@/utils/habitLogic";
import { Habit, HabitCompletion } from "@/types/habit";

function makeHabit(overrides: Partial<Habit> = {}): Habit {
  return {
    id: "h-1",
    title: "Read",
    baseGoal: 10,
    currentGoal: 10,
    minGoal: 5,
    maxGoal: 20,
    unit: "pages",
    completions: [],
    currentStreak: 0,
    longestStreak: 0,
    successStreak: 0,
    missedStreak: 0,
    adaptationCount: 0,
    shrinkThreshold: 2,
    growThreshold: 3,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

function makeCompletion(date: string, completed = true, goalAtTime = 10): HabitCompletion {
  return {
    id: `c-${date}`,
    habitId: "h-1",
    date,
    completed,
    goalAtTime,
    timestamp: `${date}T12:00:00.000Z`,
  };
}

describe("habitLogic", () => {
  it("formats local calendar dates without UTC drift", () => {
    const localMidnight = new Date(2026, 4, 15, 0, 5, 0); // May 15, 2026 00:05 local
    expect(getLocalDateString(localMidnight)).toBe("2026-05-15");
    expect(getOffsetLocalDateString(-1, localMidnight)).toBe("2026-05-14");
    expect(diffCalendarDays("2026-05-15", "2026-05-14")).toBe(1);
  });

  it("grows small goals by at least +1 and shrinks by at least -1 within bounds", () => {
    let small = makeHabit({
      baseGoal: 2,
      currentGoal: 2,
      minGoal: 1,
      maxGoal: 5,
      growThreshold: 2,
      shrinkThreshold: 2,
    });

    // Two successes should step 2 -> 3 even though Math.round(2 * 1.1) === 2
    small = applyAdaptiveGoal(small, true);
    small = applyAdaptiveGoal(small, true);
    expect(small.currentGoal).toBe(3);
    expect(small.adaptationCount).toBe(1);

    // Two misses should step 3 -> 2
    small = applyAdaptiveGoal(small, false);
    small = applyAdaptiveGoal(small, false);
    expect(small.currentGoal).toBe(2);
    expect(small.adaptationCount).toBe(2);

    // Further misses clamp at minGoal = 1
    small = applyAdaptiveGoal(small, false);
    small = applyAdaptiveGoal(small, false);
    expect(small.currentGoal).toBe(1);
    small = applyAdaptiveGoal(small, false);
    small = applyAdaptiveGoal(small, false);
    expect(small.currentGoal).toBe(1);
  });

  it("returns currentStreak 0 and longestStreak >= 1 for expired historical streaks", () => {
    const ref = new Date(2026, 5, 20, 12, 0, 0); // 2026-06-20

    // Single old entry 10 days ago
    const singleOld = calculateStreaks([makeCompletion("2026-06-10")], ref);
    expect(singleOld.currentStreak).toBe(0);
    expect(singleOld.longestStreak).toBe(1);

    // Consecutive old streak 10..12 days ago (must NOT be reported as active currentStreak)
    const oldRun = calculateStreaks(
      [
        makeCompletion("2026-06-08"),
        makeCompletion("2026-06-09"),
        makeCompletion("2026-06-10"),
      ],
      ref
    );
    expect(oldRun.currentStreak).toBe(0);
    expect(oldRun.longestStreak).toBe(3);

    // Active streak ending yesterday
    const active = calculateStreaks(
      [makeCompletion("2026-06-18"), makeCompletion("2026-06-19")],
      ref
    );
    expect(active.currentStreak).toBe(2);
    expect(active.longestStreak).toBe(2);
  });

  it("computes non-negative adaptation counts and sorts completions for lastCompleted", () => {
    const emptyHabit = makeHabit({ adaptationCount: undefined, completions: [] });
    expect(countHabitAdaptations(emptyHabit)).toBe(0);
    expect(calculateHabitStats(emptyHabit).adaptations).toBe(0);

    // Oscillation 10 -> 12 -> 10 without explicit adaptationCount
    const oscillating = makeHabit({
      adaptationCount: undefined,
      currentGoal: 10,
      completions: [
        makeCompletion("2026-06-03", true, 10),
        makeCompletion("2026-06-01", true, 10),
        makeCompletion("2026-06-02", true, 12),
      ],
    });
    expect(countHabitAdaptations(oscillating)).toBe(2);
    expect(calculateHabitStats(oscillating).lastCompleted).toBe("2026-06-03");
  });

  it("detects today's completion and entry accurately in local time", () => {
    const ref = new Date(2026, 5, 20, 9, 0, 0);
    const habit = makeHabit({ completions: [makeCompletion("2026-06-20", true)] });
    expect(isCompletedToday(habit, ref)).toBe(true);
    expect(getTodayCompletion(habit, ref)?.date).toBe("2026-06-20");
  });
});
