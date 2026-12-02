/**
 * useHabits - Central habit state hook.
 * Reads from the shared HabitsProvider context so all pages stay synchronized,
 * with an isolated fallback for standalone hook/component tests.
 */

import { useHabitsContext, useHabitsStore, HabitsContextValue } from "@/context/HabitsContext";

export function useHabits(): HabitsContextValue {
  const shared = useHabitsContext();
  // eslint-disable-next-line react-hooks/rules-of-hooks
  return shared ?? useHabitsStore();
}
