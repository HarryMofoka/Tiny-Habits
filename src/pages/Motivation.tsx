import { useMemo } from "react";
import { Navigation } from "@/components/Navigation";
import { useHabits } from "@/hooks/useHabits";
import { Card, CardContent } from "@/components/ui/card";
import { StreakCrystal3D } from "@/components/three/StreakCrystal3D";
import { Sparkles } from "lucide-react";

const MOTIVATION_MESSAGES = [
  "Every small step counts! 🌟",
  "You're building lasting change, one day at a time.",
  "Progress, not perfection. Keep going! 💪",
  "Your future self will thank you for starting today.",
  "Consistency is the secret ingredient to success.",
  "Small habits, big results. You've got this!",
];

const Motivation = () => {
  const { habits } = useHabits();

  const totalStreak = useMemo(
    () => habits.reduce((sum, h) => sum + h.currentStreak, 0),
    [habits]
  );

  // Stable fallback quote index memoized once per mount
  const fallbackQuoteIndex = useMemo(
    () => Math.floor(Math.random() * MOTIVATION_MESSAGES.length),
    []
  );

  const personalizedMessage = useMemo(() => {
    if (totalStreak > 20) return "You're on fire! 🔥 Your consistency is incredible!";
    if (totalStreak > 10) return "Amazing streak! Keep up the momentum! ⭐";
    if (totalStreak > 5) return "Great progress! You're building real momentum! 🚀";
    return MOTIVATION_MESSAGES[fallbackQuoteIndex];
  }, [totalStreak, fallbackQuoteIndex]);

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold mb-2">Motivation</h1>
        <p className="text-muted-foreground mb-8">Your personal habit coach</p>

        <Card className="bg-gradient-primary text-primary-foreground mb-6">
          <CardContent className="py-8 text-center">
            <div className="grid gap-6 md:grid-cols-[1fr_240px] items-center">
              <div className="space-y-3">
                <Sparkles className="h-10 w-10 mx-auto" />
                <p className="text-2xl font-semibold animate-fade-in">{personalizedMessage}</p>
                <p className="text-sm opacity-90">
                  Your 3D streak crystal evolves as your combined active streak grows.
                </p>
              </div>
              <div className="bg-background/15 rounded-xl p-3 backdrop-blur-sm">
                <StreakCrystal3D totalStreak={totalStreak} />
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-4 sm:grid-cols-2">
          {MOTIVATION_MESSAGES.map((msg, idx) => (
            <Card key={idx} className="hover:shadow-lg transition-shadow">
              <CardContent className="py-6 text-center">{msg}</CardContent>
            </Card>
          ))}
        </div>
      </main>
    </div>
  );
};

export default Motivation;
