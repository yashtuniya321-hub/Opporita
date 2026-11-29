import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Compass, LayoutDashboard, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { OpportiaLogo } from '@/components/shared/OpportiaLogo';

export function AuthPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6 text-center">
        <Link to="/" className="inline-block" aria-label="Opportia">
          <OpportiaLogo />
        </Link>

        <Card className="rounded-2xl border-border shadow-soft text-left">
          <CardHeader className="text-center pb-2">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#E9DDFB]/60 text-[#5B21B6] dark:bg-[#5B21B6]/30 dark:text-[#E9DDFB] mb-2">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <CardTitle className="font-serif text-2xl text-foreground">
              Open Access Platform
            </CardTitle>
            <CardDescription className="text-xs text-muted-foreground mt-1">
              Opportia is publicly accessible without login or account registration.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 pt-2">
            <div className="rounded-xl border border-border bg-[#FAF6F5] p-3 text-xs text-muted-foreground leading-relaxed dark:bg-card">
              All your preferences, roadmaps, and bookmarked opportunities are preserved privately in your browser’s local storage.
            </div>

            <div className="flex flex-col gap-2.5 pt-2">
              <Button
                className="w-full rounded-full bg-[#25104F] text-white hover:bg-[#5B21B6] h-10"
                onClick={() => navigate('/dashboard')}
              >
                <LayoutDashboard className="h-4 w-4 mr-1.5" /> Open Student Dashboard
              </Button>
              <Button
                variant="outline"
                className="w-full rounded-full h-10"
                onClick={() => navigate('/opportunities')}
              >
                <Compass className="h-4 w-4 mr-1.5" /> Explore Real Opportunities <ArrowRight className="h-3.5 w-3.5 ml-1" />
              </Button>
            </div>
          </CardContent>
        </Card>

        <p className="text-xs text-muted-foreground">
          <Link to="/" className="hover:underline">
            ← Return to Home
          </Link>
        </p>
      </div>
    </div>
  );
}
