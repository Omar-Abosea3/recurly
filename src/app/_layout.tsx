import { ClerkProvider, useAuth, useUser } from "@clerk/expo";
import { tokenCache } from "@clerk/expo/token-cache";
import { SplashScreen, Stack, usePathname, useRouter, useSegments } from "expo-router";
import "@/global.css";
import { useFonts } from "expo-font";
import { useEffect, useRef } from "react";
import { PostHogProvider } from "posthog-react-native";
import { posthog } from "../lib/posthog";
import { subscriptionsStore } from "../lib/subscriptionsStore";

const publishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY ?? "";

if (!publishableKey) {
  throw new Error(
    "Missing EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY. Add your key to .env (or restore it for the selected Clerk app) and restart the dev server.",
  );
}

SplashScreen.preventAutoHideAsync();

function RootNavigation() {
  const { isLoaded, isSignedIn } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const { user } = useUser();
  const identifiedUserId = useRef<string | null>(null);
  const pathname = usePathname();

  // Manual screen tracking, since autocapture of screens is off for expo-router.
  useEffect(() => {
    posthog?.screen(pathname);
  }, [pathname]);

  // Identify once per signed-in user (login, signup or restored session) and
  // reset on sign out, so every later event and error carries the Clerk user id.
  // Also clear account-local subscription data at account boundaries.
  useEffect(() => {
    if (!isLoaded) return;

    if (isSignedIn && user?.id) {
      if (identifiedUserId.current === user.id) return;
      if (identifiedUserId.current && identifiedUserId.current !== user.id) {
        subscriptionsStore.reset();
      }
      identifiedUserId.current = user.id;
      const email =
        user.primaryEmailAddress?.emailAddress ||
        user.emailAddresses?.[0]?.emailAddress;
      const name =
        user.fullName ||
        [user.firstName, user.lastName].filter(Boolean).join(" ");
      posthog?.identify(user.id, {
        ...(email ? { email } : {}),
        ...(name ? { name } : {}),
      });
    } else if (!isSignedIn && identifiedUserId.current) {
      identifiedUserId.current = null;
      subscriptionsStore.reset();
      posthog?.reset();
    }
  }, [isLoaded, isSignedIn, user]);

  useEffect(() => {
    if (!isLoaded) return;

    const inAuthGroup = segments[0] === "(auth)";

    if (isSignedIn && inAuthGroup) {
      router.replace("/(tabs)");
    } else if (!isSignedIn && !inAuthGroup) {
      router.replace("/(auth)/sign-in");
    }
  }, [isLoaded, isSignedIn, segments, router]);

  return <Stack screenOptions={{ headerShown: false }} />;
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    "sans-regular": require("../../assets/fonts/PlusJakartaSans-Regular.ttf"),
    "sans-bold": require("../../assets/fonts/PlusJakartaSans-Bold.ttf"),
    "sans-medium": require("../../assets/fonts/PlusJakartaSans-Medium.ttf"),
    "sans-semibold": require("../../assets/fonts/PlusJakartaSans-SemiBold.ttf"),
    "sans-extrabold": require("../../assets/fonts/PlusJakartaSans-ExtraBold.ttf"),
    "sans-light": require("../../assets/fonts/PlusJakartaSans-Light.ttf"),
  });

  useEffect(() => {
    if (fontsLoaded) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded]);

  if (!fontsLoaded) return null;

  const appTree = (
    <ClerkProvider publishableKey={publishableKey} tokenCache={tokenCache}>
      <RootNavigation />
    </ClerkProvider>
  );

  // Skip the provider when PostHog is not configured so the app still boots.
  return posthog ? (
    <PostHogProvider
      client={posthog}
      autocapture={{ captureScreens: false, captureTouches: true }}
    >
      {appTree}
    </PostHogProvider>
  ) : (
    appTree
  );
}
