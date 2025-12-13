import { useState, useEffect, useMemo } from "react";
import supabase from "@/lib/supabase";
import { Session } from "@supabase/supabase-js";
import { createUserProfileObservable } from "@/lib/user-profile";
import { useObservable } from "@/hooks/observable";

export function useSession() {
  const [session, setSession] = useState<Session | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
    });

    const { data } = supabase.auth.onAuthStateChange((_, session) => {
      setSession(session);
    });

    return () => {
      data.subscription.unsubscribe();
    };
  }, []);

  return session;
}

/**
 * Hook to get user profile with optional caching
 * @param useCache - Whether to use cached profile (default: true)
 * @returns User profile or null
 */
export function useUserProfile(useCache: boolean = true) {
  const session = useSession();
  const userId = session?.user?.id;
  const userProfile$ = useMemo(
    () => createUserProfileObservable(userId, useCache),
    [userId, useCache],
  );
  return useObservable(userProfile$, null);
}
