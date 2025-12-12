import { Observable } from "rxjs";
import supabase, { invokeEdgeFunction } from "./supabase";
import { UserProfileSchema } from "@loom/shared";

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

export const createUserProfileObservable = (userId?: string) => {
  return new Observable<UserProfileSchema | null>((subscriber) => {
    if (!userId) {
      subscriber.next(null);
      return;
    }

    getUserProfile(userId).then((profile) => {
      subscriber.next(profile);
    });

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
          switch (eventType) {
            case "INSERT":
            case "UPDATE":
              subscriber.next(userProfile as UserProfileSchema);
              break;
            case "DELETE":
              subscriber.next(null);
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
