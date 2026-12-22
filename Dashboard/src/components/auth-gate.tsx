"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter, usePathname } from "next/navigation";
import { createBrowserClient } from "@/lib/supabase/client";
import { Panel } from "@/components/ui/primitives";

type UserSession = { email: string };

export function AuthGate({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [sessionChecked, setSessionChecked] = useState(false);
  const [session, setSession] = useState<UserSession | null>(null);
  const supabase = createBrowserClient();

  // Login page should never be gated — render children directly
  if (pathname === "/login") {
    return <>{children}</>;
  }

  useEffect(() => {
    let mounted = true;

    async function checkSession() {
      const { data } = await supabase.auth.getSession();
      if (mounted) {
        const email = data.session?.user?.email;
        setSession(email ? { email } : null);
        setSessionChecked(true);
      }
    }

    checkSession();

    const { data: listener } = supabase.auth.onAuthStateChange((event, sess) => {
      if (event === "SIGNED_OUT") {
        router.replace("/login");
      } else if (event === "SIGNED_IN" && sess?.user?.email) {
        setSession({ email: sess.user.email });
      }
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [router, supabase.auth]);

  if (!sessionChecked) {
    return (
      <Panel className="flex min-h-dvh items-center justify-center notch cut">
        <div className="text-center text-sm text-muted">Checking session…</div>
      </Panel>
    );
  }

  if (!session) {
    router.replace("/login");
    return null;
  }

  return <>{children}</>;
}
