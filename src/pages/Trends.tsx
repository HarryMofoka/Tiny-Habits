import { Navigation } from "@/components/Navigation";
import { useHabits } from "@/hooks/useHabits";
import { getOffsetLocalDateString } from "@/utils/habitLogic";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

type TrendDataPoint = {
  date: string;
  [habitId: string]: string | number | null;
};

const Trends = () => {
  const { habits } = useHabits();

  // Get last 30 days in local timezone
  const days = Array.from({ length: 30 }, (_, idx) => getOffsetLocalDateString(idx - 29));

  const trendData: TrendDataPoint[] = days.map((date) => {
    const dataPoint: TrendDataPoint = { date: date.slice(5) }; // MM-DD format
    habits.forEach((habit) => {
      const completion = habit.completions.find((c) => c.date === date);
      // Distinguish completed (1), missed (0), and unlogged (null)
      dataPoint[habit.id] = completion ? (completion.completed ? 1 : 0) : null;
    });
    return dataPoint;
  });

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold mb-2">Trends</h1>
        <p className="text-muted-foreground mb-8">Your habit consistency over time</p>

        {habits.length === 0 ? (
          <Card>
            <CardContent className="py-20 text-center">
              <div className="text-6xl mb-4">📈</div>
              <h2 className="text-2xl font-semibold mb-2">No trends yet</h2>
              <p className="text-muted-foreground">Start tracking habits to see trends!</p>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>30-Day Habit Completion</CardTitle>
              <CardDescription>
                Daily completion status (1 = Done, 0 = Missed, gap = Not logged)
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={400}>
                <LineChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis
                    domain={[0, 1]}
                    ticks={[0, 1]}
                    tickFormatter={(v) => (v === 1 ? "Done" : "Missed")}
                  />
                  <Tooltip
                    formatter={(value: number | string) => {
                      if (value === 1) return ["Done", "Status"];
                      if (value === 0) return ["Missed", "Status"];
                      return ["Not logged", "Status"];
                    }}
                  />
                  <Legend />
                  {habits.map((habit, idx) => (
                    <Line
                      key={habit.id}
                      type="monotone"
                      dataKey={habit.id}
                      name={habit.title}
                      stroke={habit.color || `hsl(${(idx * 67) % 360}, 70%, 50%)`}
                      strokeWidth={2}
                      connectNulls={false}
                      dot={{ r: 3 }}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
};

export default Trends;
