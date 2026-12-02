import { Navigation } from "@/components/Navigation";
import { Card, CardContent } from "@/components/ui/card";

const Privacy = () => (
  <div className="min-h-screen bg-background">
    <Navigation />
    <main className="container mx-auto px-4 py-8 max-w-3xl">
      <h1 className="text-3xl font-bold mb-8">Privacy Policy</h1>
      <Card>
        <CardContent className="py-6 space-y-4">
          <p>
            <strong>Offline-First &amp; Privacy-Respecting Storage</strong>
          </p>
          <p>
            By default, TinyHabits stores your habits, completion history, and notes locally in your
            browser using LocalStorage. In local mode, your habit data stays on your device unless
            you explicitly export a JSON backup.
          </p>
          <p>
            <strong>Optional Cloud Sync &amp; Accounts</strong>
          </p>
          <p>
            When cloud sync is enabled and you choose to create an account and sign in, your habits
            and completion records are synced to our Supabase PostgreSQL database protected by
            per-user Row-Level Security (RLS) policies so only your authenticated account can read
            or modify your data.
          </p>
          <p>
            You can sign out at any time to return to local-only mode, export your full data as
            JSON, or clear all stored habits from the Export page.
          </p>
        </CardContent>
      </Card>
    </main>
  </div>
);

export default Privacy;
