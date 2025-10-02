import { onMessageObservable } from "@/lib/message";
import { share } from "rxjs";

export const tabBehaviorObservable =
  onMessageObservable("dispatchBehavior").pipe(share());
