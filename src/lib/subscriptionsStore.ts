import { HOME_SUBSCRIPTIONS } from "@/constants/data";
import { useSyncExternalStore } from "react";

type Listener = () => void;

let subscriptions: Subscription[] = [...HOME_SUBSCRIPTIONS];
const listeners = new Set<Listener>();

const emit = () => {
  listeners.forEach((listener) => listener());
};

export const subscriptionsStore = {
  getSnapshot() {
    return subscriptions;
  },
  subscribe(listener: Listener) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  add(subscription: Subscription) {
    subscriptions = [subscription, ...subscriptions];
    emit();
  },
  reset() {
    subscriptions = [...HOME_SUBSCRIPTIONS];
    emit();
  },
};

export function useSubscriptions() {
  return useSyncExternalStore(
    subscriptionsStore.subscribe,
    subscriptionsStore.getSnapshot,
    subscriptionsStore.getSnapshot,
  );
}
