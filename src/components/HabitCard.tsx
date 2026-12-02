/**
 * HabitCard - Interactive card component for habit tracking
 *
 * Displays a single habit with:
 * - Category badge and accent color indicator
 * - Progress towards adaptive goals
 * - Visual feedback for streaks, today's completed/missed state, and undo
 * - Optional daily check-in notes and collapsible recent notes history
 * - Mobile- and keyboard-accessible actions with descriptive aria-labels
 */

import { useState } from "react";
import {
  CheckCircle2,
  XCircle,
  Edit,
  Trash2,
  TrendingUp,
  TrendingDown,
  RotateCcw,
  MessageSquare,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Habit } from "@/types/habit";
import { getTodayCompletion } from "@/utils/habitLogic";
import { cn } from "@/lib/utils";

interface HabitCardProps {
  habit: Habit;
  onComplete: (id: string, note?: string) => void;
  onMiss: (id: string, note?: string) => void;
  onUndoToday?: (id: string) => void;
  onEdit: (habit: Habit) => void;
  onDelete: (id: string) => void;
}

export function HabitCard({
  habit,
  onComplete,
  onMiss,
  onUndoToday,
  onEdit,
  onDelete,
}: HabitCardProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [showNoteInput, setShowNoteInput] = useState(false);
  const [noteText, setNoteText] = useState("");
  const [showHistory, setShowHistory] = useState(false);

  const todayEntry = getTodayCompletion(habit);
  const isCompleted = todayEntry?.completed === true;
  const isMissed = todayEntry?.completed === false;

  // Calculate progress toward base goal (guarded against baseGoal <= 0)
  const progress =
    habit.baseGoal > 0
      ? Math.min(Math.max((habit.currentGoal / habit.baseGoal) * 100, 0), 100)
      : 0;

  const goalChanged = habit.currentGoal !== habit.baseGoal;
  const goalIncreased = habit.currentGoal > habit.baseGoal;
  const accentColor = habit.color || "#14B8A6";

  const recentNotes = [...habit.completions]
    .filter((c) => c.note && c.note.trim().length > 0)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 3);

  const handleDelete = () => {
    if (isDeleting) {
      onDelete(habit.id);
    } else {
      setIsDeleting(true);
      setTimeout(() => setIsDeleting(false), 3000);
    }
  };

  const handleCompleteClick = () => {
    const trimmed = noteText.trim() || undefined;
    onComplete(habit.id, trimmed);
    setNoteText("");
    setShowNoteInput(false);
  };

  const handleMissClick = () => {
    const trimmed = noteText.trim() || undefined;
    onMiss(habit.id, trimmed);
    setNoteText("");
    setShowNoteInput(false);
  };

  return (
    <Card
      className={cn(
        "group relative overflow-hidden transition-all duration-300 hover:shadow-lg",
        isCompleted && "border-success bg-success/5",
        isMissed && "border-warning/70 bg-warning/5"
      )}
    >
      {/* Top accent / adaptation bar */}
      <div
        className="absolute top-0 left-0 h-1.5 w-full"
        style={{
          backgroundColor: accentColor,
        }}
      />

      <CardContent className="pt-6">
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <span
                className="inline-block h-2.5 w-2.5 rounded-full shrink-0"
                style={{ backgroundColor: accentColor }}
                aria-hidden="true"
              />
              <h3 className="font-semibold text-lg truncate">{habit.title}</h3>
              {habit.category && (
                <Badge variant="outline" className="text-xs font-normal">
                  {habit.category}
                </Badge>
              )}
            </div>
            {habit.description && (
              <p className="text-sm text-muted-foreground">{habit.description}</p>
            )}
          </div>

          {/* Streak badge */}
          {habit.currentStreak > 0 && (
            <Badge variant="secondary" className="shrink-0 animate-bounce-in">
              🔥 {habit.currentStreak}
            </Badge>
          )}
        </div>

        {/* Goal display */}
        <div className="space-y-3 mb-4">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Current Goal</span>
            <div className="flex items-center gap-2">
              {goalChanged && (
                <>
                  {goalIncreased ? (
                    <TrendingUp
                      className="h-4 w-4 text-success"
                      aria-label="Goal increased"
                    />
                  ) : (
                    <TrendingDown
                      className="h-4 w-4 text-warning"
                      aria-label="Goal adjusted lower"
                    />
                  )}
                </>
              )}
              <span className="font-semibold">
                {habit.currentGoal} {habit.unit}
              </span>
            </div>
          </div>

          {/* Progress bar toward base goal */}
          <div className="space-y-1">
            <Progress value={progress} className="h-2" />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Min: {habit.minGoal}</span>
              <span>Base: {habit.baseGoal}</span>
              <span>Max: {habit.maxGoal}</span>
            </div>
          </div>
        </div>

        {/* Adaptive streaks display */}
        <div className="flex flex-wrap gap-4 text-xs text-muted-foreground mb-3">
          {habit.successStreak > 0 && (
            <div className="flex items-center gap-1">
              <span className="text-success">✓</span>
              <span>
                {habit.successStreak}/{habit.growThreshold} to grow
              </span>
            </div>
          )}
          {habit.missedStreak > 0 && (
            <div className="flex items-center gap-1">
              <span className="text-destructive">✗</span>
              <span>
                {habit.missedStreak}/{habit.shrinkThreshold} to shrink
              </span>
            </div>
          )}
        </div>

        {/* Optional note input before logging today */}
        {!todayEntry && showNoteInput && (
          <div className="mb-3">
            <Input
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Add an optional note for today..."
              maxLength={500}
              aria-label={`Daily note for ${habit.title}`}
              className="text-sm h-8"
            />
          </div>
        )}

        {/* Today's note preview if logged */}
        {todayEntry?.note && (
          <p className="text-xs text-muted-foreground italic bg-muted/50 rounded px-2.5 py-1.5 mb-3">
            “{todayEntry.note}”
          </p>
        )}

        {/* Recent notes toggle */}
        {recentNotes.length > 0 && (
          <div className="mb-1">
            <button
              type="button"
              onClick={() => setShowHistory((prev) => !prev)}
              className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
              aria-expanded={showHistory}
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span>
                Recent notes ({recentNotes.length})
              </span>
              {showHistory ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>

            {showHistory && (
              <ul className="mt-2 space-y-1.5 border-l-2 border-border pl-2.5 text-xs">
                {recentNotes.map((entry) => (
                  <li key={entry.id} className="text-muted-foreground">
                    <span className="font-medium text-foreground">{entry.date}</span>{" "}
                    <span>({entry.completed ? "Done" : "Missed"}):</span> {entry.note}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </CardContent>

      <CardFooter className="flex items-center gap-2 pt-0">
        {!todayEntry ? (
          <>
            <Button
              onClick={handleCompleteClick}
              className="flex-1 gap-1.5"
              variant="default"
              size="sm"
            >
              <CheckCircle2 className="h-4 w-4" />
              Done
            </Button>
            <Button
              onClick={handleMissClick}
              variant="outline"
              className="flex-1 gap-1.5"
              size="sm"
            >
              <XCircle className="h-4 w-4" />
              Miss
            </Button>
            <Button
              type="button"
              onClick={() => setShowNoteInput((prev) => !prev)}
              variant={showNoteInput ? "secondary" : "ghost"}
              size="icon"
              aria-label={`Add note for ${habit.title}`}
              aria-pressed={showNoteInput}
            >
              <MessageSquare className="h-4 w-4" />
            </Button>
          </>
        ) : isCompleted ? (
          <div className="flex-1 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-success font-medium text-sm">
              <CheckCircle2 className="h-4 w-4" />
              Completed today
            </div>
            {onUndoToday && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onUndoToday(habit.id)}
                className="h-7 px-2 text-xs gap-1"
                aria-label={`Undo today's completion for ${habit.title}`}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Undo
              </Button>
            )}
          </div>
        ) : (
          <div className="flex-1 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-warning font-medium text-sm">
              <XCircle className="h-4 w-4" />
              Missed today
            </div>
            {onUndoToday && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onUndoToday(habit.id)}
                className="h-7 px-2 text-xs gap-1"
                aria-label={`Undo today's miss for ${habit.title}`}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Undo
              </Button>
            )}
          </div>
        )}

        <Button
          type="button"
          onClick={() => onEdit(habit)}
          variant="ghost"
          size="icon"
          aria-label={`Edit ${habit.title}`}
          className="opacity-100 sm:opacity-70 sm:group-hover:opacity-100 focus-visible:opacity-100 transition-opacity"
        >
          <Edit className="h-4 w-4" />
        </Button>

        <Button
          type="button"
          onClick={handleDelete}
          variant="ghost"
          size="icon"
          aria-label={isDeleting ? `Confirm delete ${habit.title}` : `Delete ${habit.title}`}
          title={isDeleting ? "Click again to confirm deletion" : "Delete habit"}
          className={cn(
            "opacity-100 sm:opacity-70 sm:group-hover:opacity-100 focus-visible:opacity-100 transition-all",
            isDeleting && "opacity-100 text-destructive bg-destructive/10"
          )}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </CardFooter>
    </Card>
  );
}
