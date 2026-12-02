import { z } from "zod";

const goalBoundsBase = z.object({
  baseGoal: z.coerce
    .number({ invalid_type_error: "Base goal must be a number" })
    .int("Base goal must be a whole number")
    .min(1, "Base goal must be at least 1"),
  currentGoal: z.coerce
    .number({ invalid_type_error: "Current goal must be a number" })
    .int("Current goal must be a whole number")
    .min(1, "Current goal must be at least 1"),
  minGoal: z.coerce
    .number({ invalid_type_error: "Minimum goal must be a number" })
    .int("Minimum goal must be a whole number")
    .min(1, "Minimum goal must be at least 1"),
  maxGoal: z.coerce
    .number({ invalid_type_error: "Maximum goal must be a number" })
    .int("Maximum goal must be a whole number")
    .min(1, "Maximum goal must be at least 1"),
  shrinkThreshold: z.coerce
    .number({ invalid_type_error: "Shrink threshold must be a number" })
    .int("Shrink threshold must be a whole number")
    .min(1, "Must be between 1 and 10")
    .max(10, "Must be between 1 and 10"),
  growThreshold: z.coerce
    .number({ invalid_type_error: "Grow threshold must be a number" })
    .int("Grow threshold must be a whole number")
    .min(1, "Must be between 1 and 10")
    .max(10, "Must be between 1 and 10"),
});

function refineGoalBounds<
  T extends {
    minGoal: number;
    baseGoal: number;
    currentGoal: number;
    maxGoal: number;
  },
>(data: T, ctx: z.RefinementCtx) {
  if (data.minGoal > data.maxGoal) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["minGoal"],
      message: "Minimum goal cannot exceed maximum goal",
    });
  }
  if (data.baseGoal < data.minGoal || data.baseGoal > data.maxGoal) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["baseGoal"],
      message: `Base goal must be between ${data.minGoal} and ${data.maxGoal}`,
    });
  }
  if (data.currentGoal < data.minGoal || data.currentGoal > data.maxGoal) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["currentGoal"],
      message: `Current goal must be between ${data.minGoal} and ${data.maxGoal}`,
    });
  }
}

export const goalUpdateSchema = goalBoundsBase.superRefine(refineGoalBounds);
export type GoalUpdateInput = z.infer<typeof goalUpdateSchema>;

export const habitFormSchema = goalBoundsBase
  .extend({
    title: z.string().trim().min(1, "Habit name is required").max(100, "Habit name is too long"),
    description: z.string().trim().max(500, "Description is too long").optional().default(""),
    unit: z.string().trim().min(1, "Unit is required").max(40, "Unit is too long"),
    category: z.string().trim().max(50, "Category is too long").optional().default(""),
    color: z
      .string()
      .regex(/^#[0-9a-fA-F]{6}$/, "Color must be a valid hex code")
      .optional()
      .default("#14B8A6"),
  })
  .superRefine(refineGoalBounds);

export type ValidatedHabitFormData = z.infer<typeof habitFormSchema>;

export const habitCompletionSchema = z.object({
  id: z.string().min(1),
  habitId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD"),
  completed: z.boolean(),
  goalAtTime: z.number().min(1),
  note: z.string().max(500).optional(),
  timestamp: z.string().min(1),
});

export const habitSchema = z
  .object({
    id: z.string().min(1),
    title: z.string().min(1),
    description: z.string().optional(),
    category: z.string().optional(),
    icon: z.string().optional(),
    baseGoal: z.number().int().min(1),
    currentGoal: z.number().int().min(1),
    minGoal: z.number().int().min(1),
    maxGoal: z.number().int().min(1),
    unit: z.string().min(1),
    completions: z.array(habitCompletionSchema),
    currentStreak: z.number().int().min(0),
    longestStreak: z.number().int().min(0),
    successStreak: z.number().int().min(0),
    missedStreak: z.number().int().min(0),
    adaptationCount: z.number().int().min(0).optional(),
    shrinkThreshold: z.number().int().min(1).max(10),
    growThreshold: z.number().int().min(1).max(10),
    createdAt: z.string().min(1),
    updatedAt: z.string().min(1),
    color: z.string().optional(),
  })
  .superRefine(refineGoalBounds);

export const habitBackupSchema = z.object({
  version: z.string().min(1).optional().default("1.0"),
  exportedAt: z.string().optional(),
  habits: z.array(habitSchema),
});

export type ValidatedHabitBackup = z.infer<typeof habitBackupSchema>;
