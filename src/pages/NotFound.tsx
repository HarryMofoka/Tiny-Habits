import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { Navigation } from "@/components/Navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Home } from "lucide-react";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main className="container mx-auto px-4 py-20 flex items-center justify-center">
        <Card className="max-w-md w-full">
          <CardContent className="py-12 text-center space-y-4">
            <h1 className="text-6xl font-bold text-primary">404</h1>
            <h2 className="text-xl font-semibold text-foreground">Page not found</h2>
            <p className="text-sm text-muted-foreground">
              The route <code className="bg-muted px-1.5 py-0.5 rounded">{location.pathname}</code>{" "}
              does not exist.
            </p>
            <Button asChild className="gap-2 mt-2">
              <Link to="/">
                <Home className="h-4 w-4" />
                Return to Habits
              </Link>
            </Button>
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default NotFound;
