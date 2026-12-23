import { posthog } from "@/src/lib/posthog";

type LogAttributes = Record<string, string | number | boolean>;

/**
 * Dedicated logger for PostHog Logs. Only lines emitted through this logger are exported;
 * the app's own console output is not routed anywhere. No-op when PostHog is not configured.
 * Never pass secrets, request bodies, or user data in attributes.
 */
export const appLogger = {
  info(message: string, attributes?: LogAttributes) {
    posthog?.logger.info(message, attributes);
  },
};
