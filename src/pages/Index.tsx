/**
 * Index Page - Main Habit List
 * Display all habits as cards with filtering, category selection, search, and quick actions
 */

import { useMemo, useState } from "react";
import { Navigation } from "@/components/Navigation";
import { HabitCard } from "@/components/HabitCard";
import { AddHabitModal, HabitFormData } from "@/components/AddHabitModal";
import { HabitGarden3D } from "@/components/three/HabitGarden3D";
import { useHabits } from "@/hooks/useHabits";
import { Habit, HabitFilter } from "@/types/habit";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Loader2, Search, X } from "lucide-react";

const STATUS_FILTERS: { value: HabitFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "active", label: "Active Streaks" },
  { value: "thriving", label: "Thriving" },
  { value: "struggling", label: "Struggling" },
];

const Index = () => {
  const {
    habits,
    isLoading,
    addHabit,
    updateHabit,
    deleteHabit,
    completeHabit,
    missHabit,
    undoToday,
  } = useHabits();

  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [statusFilter, setStatusFilter] = useState<HabitFilter>("all");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const categories = useMemo(() => {
    const set = new Set<string>();
    habits.forEach((h) => {
      if (h.category && h.category.trim()) {
        set.add(h.category.trim());
      }
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [habits]);

  const filteredHabits = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return habits.filter((habit) => {
      if (statusFilter === "active" && habit.currentStreak <= 0) return false;
      if (statusFilter === "thriving" && habit.currentGoal <= habit.baseGoal) return false;
      if (
        statusFilter === "struggling" &&
        !(habit.currentGoal < habit.baseGoal || habit.missedStreak > 0)
      ) {
        return false;
      }

      if (selectedCategory !== "all" && (habit.category?.trim() || "") !== selectedCategory) {
        return false;
      }

      if (query) {
        const hay = `${habit.title} ${habit.description ?? ""} ${habit.category ?? ""}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }

      return true;
    });
  }, [habits, statusFilter, selectedCategory, searchQuery]);

  const handleAddHabit = (data: HabitFormData) => {
    addHabit(data);
  };

  const handleEditHabit = (data: HabitFormData) => {
    if (editingHabit) {
      updateHabit(editingHabit.id, data);
      setEditingHabit(null);
    }
  };

  const handleOpenEdit = (habit: Habit) => {
    setEditingHabit(habit);
  };

  const resetFilters = () => {
    setStatusFilter("all");
    setSelectedCategory("all");
    setSearchQuery("");
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navigation />

      <main className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl sm:text-4xl font-bold mb-2">Your Habits</h1>
            <p className="text-muted-foreground">
              Build lasting change, one tiny habit at a time
            </p>
          </div>
          <AddHabitModal onSubmit={handleAddHabit} />
        </div>

        {/* Interactive 3D Habit Terrarium */}
        <HabitGarden3D habits={habits} />

        {/* Filter & Search Bar */}
        {habits.length > 0 && (
          <div className="space-y-3 mb-6">
            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter habits by status">
                {STATUS_FILTERS.map((f) => (
                  <Button
                    key={f.value}
                    type="button"
                    size="sm"
                    variant={statusFilter === f.value ? "default" : "outline"}
                    onClick={() => setStatusFilter(f.value)}
                  >
                    {f.label}
                  </Button>
                ))}
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search habits..."
                  aria-label="Search habits"
                  className="pl-9 pr-8 h-9"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            {categories.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter habits by category">
                <span className="text-xs text-muted-foreground mr-1">Categories:</span>
                <Button
                  type="button"
                  size="sm"
                  variant={selectedCategory === "all" ? "secondary" : "ghost"}
                  className="h-7 text-xs"
                  onClick={() => setSelectedCategory("all")}
                >
                  All
                </Button>
                {categories.map((cat) => (
                  <Button
                    key={cat}
                    type="button"
                    size="sm"
                    variant={selectedCategory === cat ? "secondary" : "ghost"}
                    className="h-7 text-xs"
                    onClick={() => setSelectedCategory(cat)}
                  >
                    {cat}
                  </Button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Habits grid */}
        {habits.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="mb-6 text-6xl">🌱</div>
            <h2 className="text-2xl font-semibold mb-2">No habits yet</h2>
            <p className="text-muted-foreground mb-6 max-w-md">
              Start your journey by creating your first habit.
              Goals will adapt to your performance automatically!
            </p>
            <AddHabitModal onSubmit={handleAddHabit} />
          </div>
        ) : filteredHabits.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center border border-dashed rounded-lg">
            <p className="text-lg font-medium mb-1">No matching habits</p>
            <p className="text-sm text-muted-foreground mb-4">
              Try adjusting your filter or search query.
            </p>
            <Button variant="outline" size="sm" onClick={resetFilters}>
              Reset Filters
            </Button>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredHabits.map((habit) => (
              <HabitCard
                key={habit.id}
                habit={habit}
                onComplete={completeHabit}
                onMiss={missHabit}
                onUndoToday={undoToday}
                onEdit={handleOpenEdit}
                onDelete={deleteHabit}
              />
            ))}
          </div>
        )}

        {/* Edit modal */}
        {editingHabit && (
          <AddHabitModal
            open={!!editingHabit}
            onOpenChange={(open) => !open && setEditingHabit(null)}
            editHabit={editingHabit}
            onSubmit={handleEditHabit}
          />
        )}
      </main>
    </div>
  );
};

export default Index;
