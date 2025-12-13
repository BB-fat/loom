import { Observable } from "rxjs";
import supabase, { invokeEdgeFunction } from "./supabase";
import { UserProfileSchema } from "@loom/shared";
import { cachedUserProfile } from "./storage";

export async function getUserProfile(
  userId: string,
): Promise<UserProfileSchema | null> {
  try {
    const { data, error } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("user_id", userId)
      .single();

    if (!data) {
      return null;
    }

    if (error) {
      console.error("[loom] user-profile: select error", error);
      return null;
    }

    return data as UserProfileSchema;
  } catch (err) {
    console.error("[loom] user-profile: select exception", err);
    return null;
  }
}

/**
 * Update user identity settings via update-user-identity edge function
 * @param params - Object containing identity and/or enabled parameters
 * @returns Updated user profile or null if failed
 */
export async function updateUserIdentitySettings(params: {
  identity?: string | null;
  enabled?: boolean;
}): Promise<UserProfileSchema | null> {
  try {
    const { data, error, status } = await invokeEdgeFunction<{
      success: boolean;
      profile: UserProfileSchema;
    }>("update-user-identity", { body: params });

    if (error) {
      console.error(
        "[loom] user-profile: update-user-identity failed",
        status,
        error,
      );
      return null;
    }

    if (data?.profile) {
      return data.profile as UserProfileSchema;
    }

    return null;
  } catch (err) {
    console.error("[loom] user-profile: update-user-identity exception", err);
    return null;
  }
}

/**
 * Update user identity only
 * @param identity - User identity string (max 10 chars) or null to clear
 * @returns Updated user profile or null if failed
 */
export async function updateUserIdentity(
  identity: string | null,
): Promise<UserProfileSchema | null> {
  return updateUserIdentitySettings({ identity });
}

/**
 * Update user identity enabled status only
 * @param enabled - Whether to enable identity-based predictions
 * @returns Updated user profile or null if failed
 */
export async function updateUserIdentityEnabled(
  enabled: boolean,
): Promise<UserProfileSchema | null> {
  return updateUserIdentitySettings({ enabled });
}

/**
 * Create an Observable for user profile with optional caching
 * @param userId - User ID to fetch profile for
 * @param useCache - Whether to use local storage cache (default: true)
 * @returns Observable that emits user profile updates
 */
export const createUserProfileObservable = (
  userId?: string,
  useCache: boolean = true,
) => {
  return new Observable<UserProfileSchema | null>((subscriber) => {
    if (!userId) {
      subscriber.next(null);
      return;
    }

    if (useCache) {
      // Cache invalidation: clear cache if userId changed
      (async () => {
        try {
          const cached = await cachedUserProfile.getValue();
          if (cached && cached.user_id !== userId) {
            await cachedUserProfile.setValue(null);
          }
        } catch (err) {
          console.error("[loom] user-profile: cache invalidation error", err);
        }
      })();

      // Emit cached value immediately (fast path)
      cachedUserProfile
        .getValue()
        .then((cached) => {
          if (cached && cached.user_id === userId) {
            subscriber.next(cached);
          } else {
            subscriber.next(null);
          }
        })
        .catch((err) => {
          console.error("[loom] user-profile: cache read error", err);
          subscriber.next(null);
        });
    }

    // Fetch fresh data (background if cache enabled, foreground if not)
    getUserProfile(userId)
      .then((profile) => {
        subscriber.next(profile);
        // Update cache with fresh data if caching is enabled
        if (useCache && profile) {
          cachedUserProfile.setValue(profile).catch((err) => {
            console.error("[loom] user-profile: cache write error", err);
          });
        }
      })
      .catch((err) => {
        console.error("[loom] user-profile: fetch error", err);
      });

    // Set up realtime subscription for live updates
    const channel = supabase
      .channel("table-db-changes")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "user_profiles",
        },
        ({ eventType, new: userProfile }) => {
          let updatedProfile: UserProfileSchema | null = null;

          switch (eventType) {
            case "INSERT":
            case "UPDATE":
              updatedProfile = userProfile as UserProfileSchema;
              subscriber.next(updatedProfile);
              // Update cache on realtime events if caching is enabled
              if (useCache) {
                cachedUserProfile.setValue(updatedProfile).catch((err) => {
                  console.error(
                    "[loom] user-profile: cache update error on realtime event",
                    err,
                  );
                });
              }
              break;
            case "DELETE":
              subscriber.next(null);
              // Clear cache on delete if caching is enabled
              if (useCache) {
                cachedUserProfile.setValue(null).catch((err) => {
                  console.error(
                    "[loom] user-profile: cache clear error on delete",
                    err,
                  );
                });
              }
              break;
          }
        },
      )
      .subscribe();

    return () => {
      channel.unsubscribe();
    };
  });
};
