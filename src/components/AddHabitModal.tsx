/**
 * AddHabitModal Component
 * Modal dialog for creating and editing habits with Zod schema validation
 */

import { useState, useEffect } from "react";
import { Plus } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Habit } from "@/types/habit";
import { habitFormSchema } from "@/schemas/habitSchema";

interface AddHabitModalProps {
  onSubmit: (habitData: HabitFormData) => void;
  editHabit?: Habit | null;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: React.ReactNode;
}

export interface HabitFormData {
  title: string;
  description?: string;
  baseGoal: number;
  currentGoal: number;
  minGoal: number;
  maxGoal: number;
  unit: string;
  shrinkThreshold: number;
  growThreshold: number;
  category?: string;
  color?: string;
}

const CATEGORY_PRESETS = [
  "Health & Fitness",
  "Mindfulness",
  "Learning",
  "Productivity",
  "Creativity",
  "Finance",
];

const COLOR_SWATCHES = [
  "#14B8A6",
  "#3B82F6",
  "#8B5CF6",
  "#EC4899",
  "#F59E0B",
  "#10B981",
  "#EF4444",
  "#06B6D4",
];

const defaultFormData: HabitFormData = {
  title: "",
  description: "",
  baseGoal: 10,
  currentGoal: 10,
  minGoal: 5,
  maxGoal: 20,
  unit: "minutes",
  shrinkThreshold: 2,
  growThreshold: 3,
  category: "",
  color: "#14B8A6",
};

type FormErrors = Partial<Record<keyof HabitFormData, string>>;

export function AddHabitModal({
  onSubmit,
  editHabit,
  open,
  onOpenChange,
  trigger,
}: AddHabitModalProps) {
  const [isOpen, setIsOpen] = useState(open ?? false);
  const [formData, setFormData] = useState<HabitFormData>(defaultFormData);
  const [errors, setErrors] = useState<FormErrors>({});

  // Sync external open state
  useEffect(() => {
    if (open !== undefined) {
      setIsOpen(open);
    }
  }, [open]);

  // Load edit data
  useEffect(() => {
    if (editHabit) {
      setFormData({
        title: editHabit.title,
        description: editHabit.description ?? "",
        baseGoal: editHabit.baseGoal,
        currentGoal: editHabit.currentGoal,
        minGoal: editHabit.minGoal,
        maxGoal: editHabit.maxGoal,
        unit: editHabit.unit,
        shrinkThreshold: editHabit.shrinkThreshold,
        growThreshold: editHabit.growThreshold,
        category: editHabit.category ?? "",
        color: editHabit.color ?? "#14B8A6",
      });
    } else {
      setFormData(defaultFormData);
    }
    setErrors({});
  }, [editHabit]);

  const handleOpenChange = (newOpen: boolean) => {
    setIsOpen(newOpen);
    onOpenChange?.(newOpen);
    if (!newOpen) {
      setFormData(defaultFormData);
      setErrors({});
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const parsed = habitFormSchema.safeParse(formData);
    if (!parsed.success) {
      const nextErrors: FormErrors = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0] as keyof HabitFormData | undefined;
        if (field && !nextErrors[field]) {
          nextErrors[field] = issue.message;
        }
      }
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    onSubmit(parsed.data);
    handleOpenChange(false);
  };

  const updateField = (field: keyof HabitFormData, value: string | number) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      {trigger ? (
        <DialogTrigger asChild>{trigger}</DialogTrigger>
      ) : (
        <DialogTrigger asChild>
          <Button className="gap-2 shadow-lg animate-bounce-in">
            <Plus className="h-5 w-5" />
            Add Habit
          </Button>
        </DialogTrigger>
      )}

      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <form onSubmit={handleSubmit} noValidate>
          <DialogHeader>
            <DialogTitle>
              {editHabit ? "Edit Habit" : "Create New Habit"}
            </DialogTitle>
            <DialogDescription>
              Set up your habit with adaptive goals that adjust to your performance.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            {/* Basic info */}
            <div className="space-y-4">
              <div>
                <Label htmlFor="title">Habit Name *</Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) => updateField("title", e.target.value)}
                  placeholder="e.g., Read, Exercise, Meditate"
                  aria-invalid={!!errors.title}
                  required
                />
                {errors.title && (
                  <p className="text-xs text-destructive mt-1" role="alert">
                    {errors.title}
                  </p>
                )}
              </div>

              <div>
                <Label htmlFor="description">Description (optional)</Label>
                <Textarea
                  id="description"
                  value={formData.description ?? ""}
                  onChange={(e) => updateField("description", e.target.value)}
                  placeholder="Add more details about this habit..."
                  rows={2}
                />
                {errors.description && (
                  <p className="text-xs text-destructive mt-1" role="alert">
                    {errors.description}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="unit">Unit *</Label>
                  <Input
                    id="unit"
                    value={formData.unit}
                    onChange={(e) => updateField("unit", e.target.value)}
                    placeholder="e.g., minutes, pages, reps"
                    aria-invalid={!!errors.unit}
                  />
                  {errors.unit && (
                    <p className="text-xs text-destructive mt-1" role="alert">
                      {errors.unit}
                    </p>
                  )}
                </div>

                <div>
                  <Label htmlFor="category">Category (optional)</Label>
                  <Input
                    id="category"
                    list="habit-category-presets"
                    value={formData.category ?? ""}
                    onChange={(e) => updateField("category", e.target.value)}
                    placeholder="e.g., Health & Fitness, Learning"
                    aria-invalid={!!errors.category}
                  />
                  <datalist id="habit-category-presets">
                    {CATEGORY_PRESETS.map((cat) => (
                      <option key={cat} value={cat} />
                    ))}
                  </datalist>
                  {errors.category && (
                    <p className="text-xs text-destructive mt-1" role="alert">
                      {errors.category}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <Label htmlFor="color">Accent Color</Label>
                <div className="flex flex-wrap items-center gap-2 mt-2">
                  {COLOR_SWATCHES.map((swatch) => (
                    <button
                      key={swatch}
                      type="button"
                      onClick={() => updateField("color", swatch)}
                      className={`h-7 w-7 rounded-full border-2 transition-transform hover:scale-110 ${
                        formData.color?.toLowerCase() === swatch.toLowerCase()
                          ? "border-foreground scale-110"
                          : "border-transparent"
                      }`}
                      style={{ backgroundColor: swatch }}
                      aria-label={`Select color ${swatch}`}
                      aria-pressed={formData.color?.toLowerCase() === swatch.toLowerCase()}
                    />
                  ))}
                  <Input
                    id="color"
                    type="color"
                    value={formData.color || "#14B8A6"}
                    onChange={(e) => updateField("color", e.target.value)}
                    className="h-8 w-12 p-1 cursor-pointer"
                    aria-label="Custom accent color"
                  />
                </div>
                {errors.color && (
                  <p className="text-xs text-destructive mt-1" role="alert">
                    {errors.color}
                  </p>
                )}
              </div>
            </div>

            {/* Goal settings */}
            <div className="space-y-4 border-t pt-4">
              <h4 className="font-semibold text-sm">Goal Settings</h4>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="baseGoal">Base Goal *</Label>
                  <Input
                    id="baseGoal"
                    type="number"
                    min="1"
                    value={formData.baseGoal}
                    onChange={(e) => updateField("baseGoal", Number(e.target.value))}
                    aria-invalid={!!errors.baseGoal}
                  />
                  {errors.baseGoal ? (
                    <p className="text-xs text-destructive mt-1" role="alert">
                      {errors.baseGoal}
                    </p>
                  ) : (
                    <p className="text-xs text-muted-foreground mt-1">Your target</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="currentGoal">Starting Goal *</Label>
                  <Input
                    id="currentGoal"
                    type="number"
                    min="1"
                    value={formData.currentGoal}
                    onChange={(e) => updateField("currentGoal", Number(e.target.value))}
                    aria-invalid={!!errors.currentGoal}
                  />
                  {errors.currentGoal ? (
                    <p className="text-xs text-destructive mt-1" role="alert">
                      {errors.currentGoal}
                    </p>
                  ) : (
                    <p className="text-xs text-muted-foreground mt-1">Where to begin</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="minGoal">Minimum Goal *</Label>
                  <Input
                    id="minGoal"
                    type="number"
                    min="1"
                    value={formData.minGoal}
                    onChange={(e) => updateField("minGoal", Number(e.target.value))}
                    aria-invalid={!!errors.minGoal}
                  />
                  {errors.minGoal ? (
                    <p className="text-xs text-destructive mt-1" role="alert">
                      {errors.minGoal}
                    </p>
                  ) : (
                    <p className="text-xs text-muted-foreground mt-1">Safety floor</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="maxGoal">Maximum Goal *</Label>
                  <Input
                    id="maxGoal"
                    type="number"
                    min="1"
                    value={formData.maxGoal}
                    onChange={(e) => updateField("maxGoal", Number(e.target.value))}
                    aria-invalid={!!errors.maxGoal}
                  />
                  {errors.maxGoal ? (
                    <p className="text-xs text-destructive mt-1" role="alert">
                      {errors.maxGoal}
                    </p>
                  ) : (
                    <p className="text-xs text-muted-foreground mt-1">Ceiling</p>
                  )}
                </div>
              </div>
            </div>

            {/* Adaptation settings */}
            <div className="space-y-4 border-t pt-4">
              <h4 className="font-semibold text-sm">Adaptation Thresholds</h4>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="shrinkThreshold">Misses to Shrink (1–10)</Label>
                  <Input
                    id="shrinkThreshold"
                    type="number"
                    min="1"
                    max="10"
                    value={formData.shrinkThreshold}
                    onChange={(e) => updateField("shrinkThreshold", Number(e.target.value))}
                    aria-invalid={!!errors.shrinkThreshold}
                  />
                  {errors.shrinkThreshold ? (
                    <p className="text-xs text-destructive mt-1" role="alert">
                      {errors.shrinkThreshold}
                    </p>
                  ) : (
                    <p className="text-xs text-muted-foreground mt-1">
                      Goal shrinks by 20% (min -1) after this many misses
                    </p>
                  )}
                </div>

                <div>
                  <Label htmlFor="growThreshold">Successes to Grow (1–10)</Label>
                  <Input
                    id="growThreshold"
                    type="number"
                    min="1"
                    max="10"
                    value={formData.growThreshold}
                    onChange={(e) => updateField("growThreshold", Number(e.target.value))}
                    aria-invalid={!!errors.growThreshold}
                  />
                  {errors.growThreshold ? (
                    <p className="text-xs text-destructive mt-1" role="alert">
                      {errors.growThreshold}
                    </p>
                  ) : (
                    <p className="text-xs text-muted-foreground mt-1">
                      Goal grows by 10% (min +1) after this many successes
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit">
              {editHabit ? "Save Changes" : "Create Habit"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
