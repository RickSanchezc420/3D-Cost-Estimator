"use client";

import { useAuth } from "@/hooks/useAuth";
import { useRouter } from "next/navigation";
import * as React from "react";
import { Logo } from "@/components/icons";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  React.useEffect(() => {
    if (!loading && !user) {
      router.push("/login");
    }
  }, [user, loading, router]);

  if (loading || !user) {
    return (
        <div className="flex min-h-screen items-center justify-center bg-background p-4">
            <div className="text-center">
                <Logo className="mx-auto h-16 w-16 text-primary animate-pulse" />
                <p className="mt-4 text-lg font-semibold text-muted-foreground">Loading User Session...</p>
            </div>
        </div>
    );
  }

  return <>{children}</>;
}
