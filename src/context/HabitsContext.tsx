import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  ReactNode,
} from "react";
import { Habit, HabitCompletion } from "@/types/habit";
import { applyAdaptiveGoal, calculateStreaks, getLocalDateString } from "@/utils/habitLogic";
import { habitBackupSchema } from "@/schemas/habitSchema";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/context/AuthContext";

export const STORAGE_KEY = "tinyhabits_data";

export type NewHabitInput = Omit<
  Habit,
  | "id"
  | "completions"
  | "currentStreak"
  | "longestStreak"
  | "successStreak"
  | "missedStreak"
  | "adaptationCount"
  | "createdAt"
  | "updatedAt"
>;

export interface HabitsContextValue {
  habits: Habit[];
  isLoading: boolean;
  isSyncing: boolean;
  lastSyncedAt: string | null;
  addHabit: (habitData: NewHabitInput) => Habit;
  updateHabit: (id: string, updates: Partial<Habit>) => void;
  deleteHabit: (id: string) => void;
  completeHabit: (id: string, note?: string) => void;
  missHabit: (id: string, note?: string) => void;
  undoToday: (id: string) => void;
  importHabits: (data: unknown) => boolean;
  exportHabits: () => { habits: Habit[]; version: string; exportedAt: string };
  clearAllHabits: () => void;
  syncNow: () => Promise<void>;
}

const HabitsContext = createContext<HabitsContextValue | null>(null);

interface DbHabitRow {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  category: string | null;
  icon: string | null;
  color: string | null;
  base_goal: number;
  current_goal: number;
  min_goal: number;
  max_goal: number;
  unit: string;
  current_streak: number;
  longest_streak: number;
  success_streak: number;
  missed_streak: number;
  adaptation_count: number;
  shrink_threshold: number;
  grow_threshold: number;
  created_at: string;
  updated_at: string;
}

interface DbCompletionRow {
  id: string;
  habit_id: string;
  user_id: string;
  date: string;
  completed: boolean;
  goal_at_time: number;
  note: string | null;
  timestamp: string;
}

function toDbHabit(habit: Habit, userId: string): DbHabitRow {
  return {
    id: habit.id,
    user_id: userId,
    title: habit.title,
    description: habit.description ?? null,
    category: habit.category ?? null,
    icon: habit.icon ?? null,
    color: habit.color ?? "#14B8A6",
    base_goal: habit.baseGoal,
    current_goal: habit.currentGoal,
    min_goal: habit.minGoal,
    max_goal: habit.maxGoal,
    unit: habit.unit,
    current_streak: habit.currentStreak,
    longest_streak: habit.longestStreak,
    success_streak: habit.successStreak,
    missed_streak: habit.missedStreak,
    adaptation_count: habit.adaptationCount ?? 0,
    shrink_threshold: habit.shrinkThreshold,
    grow_threshold: habit.growThreshold,
    created_at: habit.createdAt,
    updated_at: habit.updatedAt,
  };
}

function fromDbRows(habitRows: DbHabitRow[], completionRows: DbCompletionRow[]): Habit[] {
  const byHabit = new Map<string, HabitCompletion[]>();
  for (const c of completionRows) {
    const list = byHabit.get(c.habit_id) ?? [];
    list.push({
      id: c.id,
      habitId: c.habit_id,
      date: c.date,
      completed: c.completed,
      goalAtTime: c.goal_at_time,
      note: c.note ?? undefined,
      timestamp: c.timestamp,
    });
    byHabit.set(c.habit_id, list);
  }

  return habitRows.map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description ?? undefined,
    category: row.category ?? undefined,
    icon: row.icon ?? undefined,
    color: row.color ?? "#14B8A6",
    baseGoal: row.base_goal,
    currentGoal: row.current_goal,
    minGoal: row.min_goal,
    maxGoal: row.max_goal,
    unit: row.unit,
    completions: byHabit.get(row.id) ?? [],
    currentStreak: row.current_streak,
    longestStreak: row.longest_streak,
    successStreak: row.success_streak,
    missedStreak: row.missed_streak,
    adaptationCount: row.adaptation_count,
    shrinkThreshold: row.shrink_threshold,
    growThreshold: row.grow_threshold,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));
}

export function useHabitsStore(): HabitsContextValue {
  const { user } = useAuth();
  const [habits, setHabits] = useState<Habit[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const habitsRef = useRef<Habit[]>(habits);
  habitsRef.current = habits;

  // Load initial habits from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed: unknown = JSON.parse(stored);
        const validated = habitBackupSchema.safeParse(parsed);
        if (validated.success) {
          setHabits(validated.data.habits as Habit[]);
        } else if (
          parsed &&
          typeof parsed === "object" &&
          "habits" in parsed &&
          Array.isArray((parsed as { habits: unknown }).habits)
        ) {
          setHabits((parsed as { habits: Habit[] }).habits);
        }
      }
    } catch (error) {
      console.error("Failed to load habits:", error);
      toast({
        title: "Error loading habits",
        description: "Could not load your habits from storage.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Persist to localStorage whenever habits change (offline-first cache)
  useEffect(() => {
    if (!isLoading) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ habits, version: "1.0" }));
      } catch (error) {
        console.error("Failed to save habits:", error);
        toast({
          title: "Error saving habits",
          description: "Could not save your habits to storage.",
          variant: "destructive",
        });
      }
    }
  }, [habits, isLoading]);

  const pushHabitsToCloud = useCallback(async (list: Habit[], userId: string) => {
    if (!supabase) return;
    if (list.length > 0) {
      const habitRows = list.map((h) => toDbHabit(h, userId));
      const { error: hErr } = await supabase.from("habits").upsert(habitRows, { onConflict: "id" });
      if (hErr) throw hErr;

      const completionRows: DbCompletionRow[] = list.flatMap((h) =>
        h.completions.map((c) => ({
          id: c.id,
          habit_id: h.id,
          user_id: userId,
          date: c.date,
          completed: c.completed,
          goal_at_time: c.goalAtTime,
          note: c.note ?? null,
          timestamp: c.timestamp,
        }))
      );
      if (completionRows.length > 0) {
        const { error: cErr } = await supabase
          .from("habit_completions")
          .upsert(completionRows, { onConflict: "id" });
        if (cErr) throw cErr;
      }
    }
  }, []);

  // Pull & merge local habits with Supabase when a user signs in
  const syncNow = useCallback(async () => {
    if (!supabase || !user) return;
    setIsSyncing(true);
    try {
      const [{ data: remoteHabits, error: hErr }, { data: remoteCompletions, error: cErr }] =
        await Promise.all([
          supabase.from("habits").select("*").eq("user_id", user.id),
          supabase.from("habit_completions").select("*").eq("user_id", user.id),
        ]);

      if (hErr) throw hErr;
      if (cErr) throw cErr;

      const cloudList = fromDbRows(
        (remoteHabits ?? []) as DbHabitRow[],
        (remoteCompletions ?? []) as DbCompletionRow[]
      );

      // Merge local-only habits (migration path on first sign-in)
      const mergedMap = new Map<string, Habit>();
      for (const h of cloudList) mergedMap.set(h.id, h);
      let migratedCount = 0;
      for (const localHabit of habitsRef.current) {
        const existing = mergedMap.get(localHabit.id);
        if (!existing) {
          mergedMap.set(localHabit.id, localHabit);
          migratedCount++;
        } else if (localHabit.updatedAt > existing.updatedAt) {
          mergedMap.set(localHabit.id, localHabit);
        }
      }

      const merged = Array.from(mergedMap.values());
      setHabits(merged);
      await pushHabitsToCloud(merged, user.id);
      setLastSyncedAt(new Date().toISOString());

      if (migratedCount > 0) {
        toast({
          title: "Local habits migrated",
          description: `Synced ${migratedCount} local habit${migratedCount !== 1 ? "s" : ""} to your cloud account.`,
        });
      }
    } catch (err) {
      console.error("Cloud sync failed:", err);
      toast({
        title: "Cloud sync paused",
        description: "Your changes remain safely stored locally and will retry later.",
        variant: "destructive",
      });
    } finally {
      setIsSyncing(false);
    }
  }, [user, pushHabitsToCloud]);

  useEffect(() => {
    if (user && !isLoading) {
      void syncNow();
    }
  }, [user, isLoading, syncNow]);

  const persistSingleToCloud = useCallback(
    (habit: Habit) => {
      if (!supabase || !user) return;
      void pushHabitsToCloud([habit], user.id).catch((err) =>
        console.error("Background habit sync failed:", err)
      );
    },
    [user, pushHabitsToCloud]
  );

  const addHabit = useCallback(
    (habitData: NewHabitInput) => {
      const now = new Date().toISOString();
      const newHabit: Habit = {
        ...habitData,
        id: crypto.randomUUID(),
        completions: [],
        currentStreak: 0,
        longestStreak: 0,
        successStreak: 0,
        missedStreak: 0,
        adaptationCount: 0,
        createdAt: now,
        updatedAt: now,
      };

      setHabits((prev) => [...prev, newHabit]);
      persistSingleToCloud(newHabit);

      toast({
        title: "Habit created! 🎉",
        description: `"${newHabit.title}" has been added to your habits.`,
      });

      return newHabit;
    },
    [persistSingleToCloud]
  );

  const updateHabit = useCallback(
    (id: string, updates: Partial<Habit>) => {
      let updatedRecord: Habit | null = null;
      setHabits((prev) =>
        prev.map((h) => {
          if (h.id !== id) return h;
          updatedRecord = { ...h, ...updates, updatedAt: new Date().toISOString() };
          return updatedRecord;
        })
      );
      if (updatedRecord) {
        persistSingleToCloud(updatedRecord);
      }

      toast({
        title: "Habit updated",
        description: "Your changes have been saved.",
      });
    },
    [persistSingleToCloud]
  );

  const deleteHabit = useCallback(
    (id: string) => {
      const habit = habitsRef.current.find((h) => h.id === id);
      setHabits((prev) => prev.filter((h) => h.id !== id));

      if (supabase && user) {
        void supabase
          .from("habits")
          .delete()
          .eq("id", id)
          .eq("user_id", user.id)
          .then(({ error }) => {
            if (error) console.error("Cloud delete failed:", error);
          });
      }

      toast({
        title: "Habit deleted",
        description: habit ? `"${habit.title}" has been removed.` : "Habit removed.",
      });
    },
    [user]
  );

  const completeHabit = useCallback(
    (id: string, note?: string) => {
      let synced: Habit | null = null;
      setHabits((prev) =>
        prev.map((habit) => {
          if (habit.id !== id) return habit;

          const today = getLocalDateString();
          const existingCompletion = habit.completions.find((c) => c.date === today);

          if (existingCompletion?.completed) {
            toast({
              title: "Already completed",
              description: "You've already marked this habit as done today!",
            });
            return habit;
          }

          const adaptedHabit = applyAdaptiveGoal(habit, true);

          const completion: HabitCompletion = {
            id: existingCompletion?.id ?? crypto.randomUUID(),
            habitId: id,
            date: today,
            completed: true,
            goalAtTime: habit.currentGoal,
            note,
            timestamp: new Date().toISOString(),
          };

          const updatedCompletions = existingCompletion
            ? habit.completions.map((c) => (c.date === today ? completion : c))
            : [...habit.completions, completion];

          const { currentStreak, longestStreak } = calculateStreaks(updatedCompletions);

          const updatedHabit: Habit = {
            ...adaptedHabit,
            completions: updatedCompletions,
            currentStreak,
            longestStreak,
            updatedAt: new Date().toISOString(),
          };

          if (adaptedHabit.currentGoal > habit.currentGoal) {
            toast({
              title: "Awesome! Goal increased! 📈",
              description: `Your goal for "${habit.title}" is now ${adaptedHabit.currentGoal} ${habit.unit}.`,
            });
          } else {
            toast({
              title: "Great job! ✅",
              description: `Streak: ${updatedHabit.currentStreak} day${updatedHabit.currentStreak !== 1 ? "s" : ""}`,
            });
          }

          synced = updatedHabit;
          return updatedHabit;
        })
      );

      if (synced) persistSingleToCloud(synced);
    },
    [persistSingleToCloud]
  );

  const missHabit = useCallback(
    (id: string, note?: string) => {
      let synced: Habit | null = null;
      setHabits((prev) =>
        prev.map((habit) => {
          if (habit.id !== id) return habit;

          const today = getLocalDateString();
          const existingCompletion = habit.completions.find((c) => c.date === today);

          if (existingCompletion && !existingCompletion.completed) {
            toast({
              title: "Already marked as missed",
              description: "You've already logged a miss for this habit today.",
            });
            return habit;
          }

          const adaptedHabit = applyAdaptiveGoal(habit, false);

          const completion: HabitCompletion = {
            id: existingCompletion?.id ?? crypto.randomUUID(),
            habitId: id,
            date: today,
            completed: false,
            goalAtTime: habit.currentGoal,
            note,
            timestamp: new Date().toISOString(),
          };

          const updatedCompletions = existingCompletion
            ? habit.completions.map((c) => (c.date === today ? completion : c))
            : [...habit.completions, completion];

          const { currentStreak, longestStreak } = calculateStreaks(updatedCompletions);

          const updatedHabit: Habit = {
            ...adaptedHabit,
            completions: updatedCompletions,
            currentStreak,
            longestStreak: Math.max(longestStreak, habit.longestStreak),
            updatedAt: new Date().toISOString(),
          };

          if (adaptedHabit.currentGoal < habit.currentGoal) {
            toast({
              title: "Goal adjusted 🎯",
              description: `Don't worry! Your goal for "${habit.title}" is now ${adaptedHabit.currentGoal} ${habit.unit}. You've got this!`,
            });
          } else {
            toast({
              title: "Marked as missed",
              description: "That's okay! Tomorrow is a new day. Keep going! 💪",
            });
          }

          synced = updatedHabit;
          return updatedHabit;
        })
      );

      if (synced) persistSingleToCloud(synced);
    },
    [persistSingleToCloud]
  );

  const undoToday = useCallback(
    (id: string) => {
      let synced: Habit | null = null;
      let removedCompletionId: string | null = null;

      setHabits((prev) =>
        prev.map((habit) => {
          if (habit.id !== id) return habit;

          const today = getLocalDateString();
          const todayEntry = habit.completions.find((c) => c.date === today);
          if (!todayEntry) return habit;

          removedCompletionId = todayEntry.id;
          const updatedCompletions = habit.completions.filter((c) => c.date !== today);
          const { currentStreak, longestStreak } = calculateStreaks(updatedCompletions);

          const restoredGoal = todayEntry.goalAtTime;
          const goalWasAdaptedToday = restoredGoal !== habit.currentGoal;

          toast({
            title: "Today's check-in undone",
            description: `Reset today's status for "${habit.title}".`,
          });

          const nextHabit: Habit = {
            ...habit,
            currentGoal: restoredGoal,
            completions: updatedCompletions,
            currentStreak,
            longestStreak,
            successStreak: todayEntry.completed
              ? Math.max(0, habit.successStreak - 1)
              : habit.successStreak,
            missedStreak: !todayEntry.completed
              ? Math.max(0, habit.missedStreak - 1)
              : habit.missedStreak,
            adaptationCount: goalWasAdaptedToday
              ? Math.max(0, (habit.adaptationCount ?? 1) - 1)
              : habit.adaptationCount,
            updatedAt: new Date().toISOString(),
          };

          synced = nextHabit;
          return nextHabit;
        })
      );

      if (synced) persistSingleToCloud(synced);
      if (supabase && user && removedCompletionId) {
        void supabase
          .from("habit_completions")
          .delete()
          .eq("id", removedCompletionId)
          .eq("user_id", user.id);
      }
    },
    [persistSingleToCloud, user]
  );

  const importHabits = useCallback(
    (data: unknown): boolean => {
      const parsed = habitBackupSchema.safeParse(data);
      if (!parsed.success) {
        const firstIssue = parsed.error.issues[0];
        const detail = firstIssue
          ? `${firstIssue.path.join(".") || "file"}: ${firstIssue.message}`
          : "Please check the backup file format.";
        toast({
          title: "Import failed",
          description: `Invalid backup file (${detail})`,
          variant: "destructive",
        });
        return false;
      }

      const imported = parsed.data.habits as Habit[];
      setHabits(imported);
      if (supabase && user) {
        void pushHabitsToCloud(imported, user.id).catch((err) =>
          console.error("Cloud import sync failed:", err)
        );
      }
      toast({
        title: "Import successful",
        description: `Imported ${imported.length} habit${imported.length !== 1 ? "s" : ""}.`,
      });
      return true;
    },
    [user, pushHabitsToCloud]
  );

  const exportHabits = useCallback(
    () => ({ habits: habitsRef.current, version: "1.0", exportedAt: new Date().toISOString() }),
    []
  );

  const clearAllHabits = useCallback(() => {
    setHabits([]);
    if (supabase && user) {
      void supabase.from("habits").delete().eq("user_id", user.id);
    }
    toast({
      title: "All habits cleared",
      description: "Your habit data has been reset.",
    });
  }, [user]);

  return {
    habits,
    isLoading,
    isSyncing,
    lastSyncedAt,
    addHabit,
    updateHabit,
    deleteHabit,
    completeHabit,
    missHabit,
    undoToday,
    importHabits,
    exportHabits,
    clearAllHabits,
    syncNow,
  };
}

export function HabitsProvider({ children }: { children: ReactNode }) {
  const store = useHabitsStore();
  return <HabitsContext.Provider value={store}>{children}</HabitsContext.Provider>;
}

export function useHabitsContext(): HabitsContextValue | null {
  return useContext(HabitsContext);
}
