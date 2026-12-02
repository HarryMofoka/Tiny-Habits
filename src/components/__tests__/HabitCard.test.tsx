import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HabitCard } from "@/components/HabitCard";
import { Habit } from "@/types/habit";
import { getLocalDateString } from "@/utils/habitLogic";

function createHabit(overrides: Partial<Habit> = {}): Habit {
  return {
    id: "habit-1",
    title: "Push-ups",
    description: "Daily strength",
    category: "Health & Fitness",
    color: "#3B82F6",
    baseGoal: 20,
    currentGoal: 20,
    minGoal: 5,
    maxGoal: 50,
    unit: "reps",
    completions: [],
    currentStreak: 3,
    longestStreak: 5,
    successStreak: 1,
    missedStreak: 0,
    shrinkThreshold: 2,
    growThreshold: 3,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("HabitCard", () => {
  it("renders category, accessible icon buttons, and passes optional daily note on Done", async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();
    const onMiss = vi.fn();
    const onEdit = vi.fn();
    const onDelete = vi.fn();

    render(
      <HabitCard
        habit={createHabit()}
        onComplete={onComplete}
        onMiss={onMiss}
        onEdit={onEdit}
        onDelete={onDelete}
      />
    );

    expect(screen.getByText("Health & Fitness")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /edit push-ups/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /delete push-ups/i })).toBeInTheDocument();

    // Open note input, type note, click Done
    await user.click(screen.getByRole("button", { name: /add note for push-ups/i }));
    await user.type(screen.getByLabelText(/daily note for push-ups/i), "Felt strong!");
    await user.click(screen.getByRole("button", { name: /done/i }));

    expect(onComplete).toHaveBeenCalledWith("habit-1", "Felt strong!");
  });

  it("displays missed-today status with Undo and safely guards baseGoal <= 0", async () => {
    const user = userEvent.setup();
    const onUndoToday = vi.fn();
    const today = getLocalDateString();

    render(
      <HabitCard
        habit={createHabit({
          baseGoal: 0,
          completions: [
            {
              id: "c1",
              habitId: "habit-1",
              date: today,
              completed: false,
              goalAtTime: 20,
              note: "Rest day",
              timestamp: new Date().toISOString(),
            },
          ],
        })}
        onComplete={vi.fn()}
        onMiss={vi.fn()}
        onUndoToday={onUndoToday}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    expect(screen.getByText(/missed today/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /undo today's miss/i }));
    expect(onUndoToday).toHaveBeenCalledWith("habit-1");
  });
});
