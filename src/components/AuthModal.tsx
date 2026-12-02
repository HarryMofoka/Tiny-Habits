import { useState } from "react";
import { Cloud, CloudOff, LogIn, LogOut, RefreshCw, User as UserIcon } from "lucide-react";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/context/AuthContext";
import { useHabits } from "@/hooks/useHabits";

const authSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export function AuthModal() {
  const { user, isCloudEnabled, signIn, signUp, signOut } = useAuth();
  const { isSyncing, syncNow } = useHabits();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsed = authSchema.safeParse({ email, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Invalid credentials");
      return;
    }

    setSubmitting(true);
    const result =
      mode === "signin"
        ? await signIn(parsed.data.email, parsed.data.password)
        : await signUp(parsed.data.email, parsed.data.password);
    setSubmitting(false);

    if (result.error) {
      setError(result.error);
      return;
    }

    setEmail("");
    setPassword("");
    setOpen(false);
  };

  if (user) {
    return (
      <div className="flex items-center gap-1.5">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => void syncNow()}
          disabled={isSyncing}
          aria-label="Sync habits to cloud"
          title="Sync habits to cloud"
        >
          <RefreshCw className={`h-4 w-4 ${isSyncing ? "animate-spin" : ""}`} />
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => void signOut()}
          className="gap-1.5"
          aria-label="Sign out"
        >
          <LogOut className="h-4 w-4" />
          <span className="hidden lg:inline">Sign Out</span>
        </Button>
      </div>
    );
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-1.5" aria-label="Account and cloud sync">
          {isCloudEnabled ? <Cloud className="h-4 w-4" /> : <CloudOff className="h-4 w-4" />}
          <span className="hidden sm:inline">{isCloudEnabled ? "Sign In" : "Local Mode"}</span>
        </Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserIcon className="h-5 w-5 text-primary" />
            {isCloudEnabled
              ? mode === "signin"
                ? "Sign In to Cloud Sync"
                : "Create Cloud Sync Account"
              : "Local-First Storage Active"}
          </DialogTitle>
          <DialogDescription>
            {isCloudEnabled
              ? "Sync your adaptive habits securely across devices. Existing local habits are automatically migrated on first sign-in."
              : "TinyHabits is running in offline-first LocalStorage mode. Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to enable optional multi-device cloud sync."}
          </DialogDescription>
        </DialogHeader>

        {isCloudEnabled ? (
          <form onSubmit={handleSubmit} noValidate className="space-y-4 pt-2">
            <div>
              <Label htmlFor="auth-email">Email</Label>
              <Input
                id="auth-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
              />
            </div>

            <div>
              <Label htmlFor="auth-password">Password</Label>
              <Input
                id="auth-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                autoComplete={mode === "signin" ? "current-password" : "new-password"}
              />
            </div>

            {error && (
              <p className="text-xs text-destructive" role="alert">
                {error}
              </p>
            )}

            <Button type="submit" className="w-full gap-2" disabled={submitting}>
              <LogIn className="h-4 w-4" />
              {submitting
                ? "Please wait..."
                : mode === "signin"
                  ? "Sign In"
                  : "Create Account"}
            </Button>

            <div className="text-center text-xs text-muted-foreground">
              {mode === "signin" ? (
                <>
                  Don&apos;t have an account?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setMode("signup");
                      setError(null);
                    }}
                    className="text-primary underline"
                  >
                    Sign up
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setMode("signin");
                      setError(null);
                    }}
                    className="text-primary underline"
                  >
                    Sign in
                  </button>
                </>
              )}
            </div>
          </form>
        ) : (
          <div className="rounded-md bg-muted/50 p-4 text-sm text-muted-foreground space-y-2">
            <p>All your habits and history are safely saved in this browser.</p>
            <p>
              Use the <strong>Export</strong> page anytime to download a JSON backup or transfer
              your data between devices.
            </p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
