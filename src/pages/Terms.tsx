import { Navigation } from "@/components/Navigation";
import { Card, CardContent } from "@/components/ui/card";

const Terms = () => (
  <div className="min-h-screen bg-background">
    <Navigation />
    <main className="container mx-auto px-4 py-8 max-w-3xl">
      <h1 className="text-3xl font-bold mb-8">Terms of Service</h1>
      <Card>
        <CardContent className="py-6 space-y-4">
          <p>
            By using TinyHabits, you agree to use the application as-is for personal habit tracking
            and productivity.
          </p>
          <p>
            When using local-only mode, data is stored in your browser&apos;s LocalStorage and may be
            cleared if you wipe browser data. When using optional cloud sync, you are responsible
            for keeping your account credentials secure.
          </p>
          <p>
            We recommend periodically exporting your habit data as a JSON backup from the Export
            page.
          </p>
        </CardContent>
      </Card>
    </main>
  </div>
);

export default Terms;
