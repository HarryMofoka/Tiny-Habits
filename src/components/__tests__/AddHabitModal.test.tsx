import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AddHabitModal } from "@/components/AddHabitModal";

describe("AddHabitModal", () => {
  it("shows inline Zod validation errors for invalid goal bounds and submits valid data", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(<AddHabitModal open onSubmit={onSubmit} />);

    // Submit with empty title -> blocked with inline alert
    await user.click(screen.getByRole("button", { name: /create habit/i }));
    expect(await screen.findByText(/habit name is required/i)).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();

    // Fill valid name and category, but set minGoal > maxGoal
    await user.type(screen.getByLabelText(/habit name/i), "Read Books");
    await user.type(screen.getByLabelText(/category/i), "Learning");

    const minInput = screen.getByLabelText(/minimum goal/i);
    await user.clear(minInput);
    await user.type(minInput, "50");

    await user.click(screen.getByRole("button", { name: /create habit/i }));
    expect(await screen.findByText(/minimum goal cannot exceed maximum goal/i)).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();

    // Fix minGoal back to 5 and submit
    await user.clear(minInput);
    await user.type(minInput, "5");
    await user.click(screen.getByRole("button", { name: /create habit/i }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "Read Books",
        category: "Learning",
        minGoal: 5,
        baseGoal: 10,
        maxGoal: 20,
      })
    );
  });
});
