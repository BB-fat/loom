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

export async function updateUserIdentity(
  userId: string,
  identity: string | null,
): Promise<boolean> {
  try {
    const { error } = await supabase
      .from("user_profiles")
      .update({ user_identity: identity })
      .eq("user_id", userId);

    if (error) {
      console.error("[loom] user-profile: update identity error", error);
      return false;
    }

    return true;
  } catch (err) {
    console.error("[loom] user-profile: update identity exception", err);
    return false;
  }
}

export async function updateUserIdentityEnabled(
  userId: string,
  enabled: boolean,
): Promise<boolean> {
  try {
    const { error } = await supabase
      .from("user_profiles")
      .update({ user_identity_enabled: enabled })
      .eq("user_id", userId);

    if (error) {
      console.error("[loom] user-profile: update enabled error", error);
      return false;
    }

    return true;
  } catch (err) {
    console.error("[loom] user-profile: update enabled exception", err);
    return false;
  }
}

export async function generateIdentityPrompt(
  identity: string,
): Promise<boolean> {
  try {
    const { error, status } = await invokeEdgeFunction(
      "generate-identity-prompt",
      { body: { identity } },
    );

    if (error) {
      console.error(
        "[loom] user-profile: generate-identity-prompt failed",
        status,
        error,
      );
      return false;
    }

    return true;
  } catch (err) {
    console.error(
      "[loom] user-profile: generate-identity-prompt exception",
      err,
    );
    return false;
  }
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
