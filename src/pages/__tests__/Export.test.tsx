import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { HabitsProvider, STORAGE_KEY } from "@/context/HabitsContext";
import Export from "@/pages/Export";

describe("Export Page", () => {
  it("requires AlertDialog confirmation before clearing all habits", async () => {
    const user = userEvent.setup();

    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: "1.0",
        habits: [
          {
            id: "11111111-1111-1111-1111-111111111111",
            title: "Journal",
            baseGoal: 5,
            currentGoal: 5,
            minGoal: 2,
            maxGoal: 15,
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
      })
    );

    render(
      <MemoryRouter>
        <HabitsProvider>
          <Export />
        </HabitsProvider>
      </MemoryRouter>
    );

    // Click Clear All Data -> opens confirmation dialog instead of wiping immediately
    await user.click(screen.getByRole("button", { name: /clear all data/i }));
    expect(await screen.findByText(/are you absolutely sure/i)).toBeInTheDocument();

    // Cancel keeps data intact
    await user.click(screen.getByRole("button", { name: /cancel/i }));
    expect(screen.getByRole("button", { name: /export habits/i })).not.toBeDisabled();

    // Confirm clears data and disables Export button
    await user.click(screen.getByRole("button", { name: /clear all data/i }));
    await user.click(screen.getByRole("button", { name: /yes, clear all data/i }));
    expect(screen.getByRole("button", { name: /export habits/i })).toBeDisabled();
  });
});
