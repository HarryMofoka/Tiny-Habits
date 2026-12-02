import { describe, it, expect } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { ReactNode } from "react";
import { HabitsProvider } from "@/context/HabitsContext";
import { useHabits } from "@/hooks/useHabits";

const wrapper = ({ children }: { children: ReactNode }) => (
  <HabitsProvider>{children}</HabitsProvider>
);

describe("useHabits", () => {
  it("creates, completes, prevents duplicate daily misses, and undoes today's log", () => {
    const { result } = renderHook(() => useHabits(), { wrapper });

    act(() => {
      result.current.addHabit({
        title: "Meditate",
        description: "Morning breathwork",
        baseGoal: 10,
        currentGoal: 10,
        minGoal: 5,
        maxGoal: 20,
        unit: "minutes",
        shrinkThreshold: 1,
        growThreshold: 3,
        category: "Mindfulness",
        color: "#14B8A6",
      });
    });

    expect(result.current.habits).toHaveLength(1);
    const id = result.current.habits[0].id;

    // First miss shrinks goal (shrinkThreshold = 1): 10 -> 8
    act(() => {
      result.current.missHabit(id, "Busy morning");
    });
    expect(result.current.habits[0].currentGoal).toBe(8);
    expect(result.current.habits[0].completions[0].note).toBe("Busy morning");

    // Second miss on the SAME day must NOT shrink goal again
    act(() => {
      result.current.missHabit(id);
    });
    expect(result.current.habits[0].currentGoal).toBe(8);

    // Undo today restores goal back to 10 and clears today's entry
    act(() => {
      result.current.undoToday(id);
    });
    expect(result.current.habits[0].currentGoal).toBe(10);
    expect(result.current.habits[0].completions).toHaveLength(0);

    // Complete today
    act(() => {
      result.current.completeHabit(id, "Felt calm");
    });
    expect(result.current.habits[0].currentStreak).toBe(1);
    expect(result.current.habits[0].completions[0].completed).toBe(true);
  });

  it("rejects malformed JSON backups and imports valid backups via Zod", () => {
    const { result } = renderHook(() => useHabits(), { wrapper });

    let invalidOk = true;
    act(() => {
      invalidOk = result.current.importHabits({ notHabits: true });
    });
    expect(invalidOk).toBe(false);
    expect(result.current.habits).toHaveLength(0);

    let validOk = false;
    act(() => {
      validOk = result.current.importHabits({
        version: "1.0",
        habits: [
          {
            id: "11111111-1111-1111-1111-111111111111",
            title: "Walk",
            baseGoal: 15,
            currentGoal: 15,
            minGoal: 5,
            maxGoal: 30,
            unit: "minutes",
            completions: [],
            currentStreak: 0,
            longestStreak: 0,
            successStreak: 0,
            missedStreak: 0,
            shrinkThreshold: 2,
            growThreshold: 3,
            createdAt: "2026-01-01T00:00:00.000Z",
            updatedAt: "2026-01-01T00:00:00.000Z",
          },
        ],
      });
    });
    expect(validOk).toBe(true);
    expect(result.current.habits).toHaveLength(1);
    expect(result.current.habits[0].title).toBe("Walk");
  });
});
