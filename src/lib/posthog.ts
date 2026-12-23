import Constants from "expo-constants";
import { Platform } from "react-native";
import PostHog from "posthog-react-native";

// Read the project token optionally from app.config.js extras and never construct PostHog
// with a placeholder token when POSTHOG_PROJECT_TOKEN is unset.
const rawProjectToken = Constants.expoConfig?.extra?.posthogProjectToken as
  | string
  | undefined;
const token = rawProjectToken?.trim() || undefined;
const rawHost = Constants.expoConfig?.extra?.posthogHost as string | undefined;
const host = rawHost?.trim() || "https://us.i.posthog.com";

const webStorage =
  Platform.OS === "web"
    ? {
        getItem: (key: string) => {
          try {
            return globalThis.localStorage?.getItem(key) ?? null;
          } catch {
            return null;
          }
        },
        setItem: (key: string, value: string) => {
          try {
            globalThis.localStorage?.setItem(key, value);
          } catch {
            // Ignore storage write failures (e.g. private mode/quota).
          }
        },
        removeItem: (key: string) => {
          try {
            globalThis.localStorage?.removeItem(key);
          } catch {
            // Ignore storage removal failures.
          }
        },
      }
    : undefined;

if (!token && __DEV__) {
  console.error(
    "POSTHOG_PROJECT_TOKEN variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once POSTHOG_PROJECT_TOKEN is configured",
  );
}

/**
 * PostHog client instance. `null` when POSTHOG_PROJECT_TOKEN is unset.
 * Import it directly (`import { posthog } from "@/src/lib/posthog"`) and call it with `posthog?.`.
 */
export const posthog: PostHog | null = token
  ? new PostHog(token, {
      host,
      ...(webStorage ? { customStorage: webStorage } : {}),
      captureAppLifecycleEvents: true,
      // SDK-native log capture. Only lines emitted through `appLogger` (src/lib/logger.ts) are sent.
      logs: {
        serviceName: "recurrly",
        serviceVersion: Constants.expoConfig?.version,
        environment: __DEV__ ? "development" : "production",
      },
      // Global error handling: uncaught JS exceptions and unhandled promise rejections.
      errorTracking: {
        autocapture: {
          uncaughtExceptions: true,
          unhandledRejections: true,
        },
      },
    })
  : null;

if (posthog && __DEV__) {
  posthog.debug(true);
}
