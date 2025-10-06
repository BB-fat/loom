import { Observable } from "rxjs";
import supabase from "./supabase";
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
