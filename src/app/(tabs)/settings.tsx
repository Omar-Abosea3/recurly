import { useClerk, useUser } from "@clerk/expo";
import { View, Text, Pressable, Image } from "react-native";
import { SafeAreaView as RNSafeAreaView } from "react-native-safe-area-context";
import { styled } from "nativewind";
import { colors } from "@/constants/theme";
import { icons } from "@/constants/icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import { posthog } from "@/src/lib/posthog";
import { appLogger } from "@/src/lib/logger";

const SafeAreaView = styled(RNSafeAreaView);

const Settings = () => {
  const { user } = useUser();
  const { signOut } = useClerk();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  const email =
    user?.primaryEmailAddress?.emailAddress ||
    user?.emailAddresses?.[0]?.emailAddress ||
    "No email address";
  const name =
    user?.fullName ||
    [user?.firstName, user?.lastName].filter(Boolean).join(" ") ||
    "Recurrly member";

  const onSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      // Capture before sign-out so the event is still attributed to the user.
      posthog?.capture("user_signed_out");
      appLogger.info("sign-out requested");
      await signOut();
      router.replace("/(auth)/sign-in");
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-background p-5">
      <Text className="mb-6 text-3xl font-sans-bold text-primary">Settings</Text>

      <View className="rounded-3xl border border-border bg-card p-5">
        <View className="flex-row items-center gap-4">
          <View className="size-14 items-center justify-center rounded-2xl bg-accent/15">
            <Image
              source={user?.imageUrl ? { uri: user.imageUrl } : icons.logo}
              className={user?.imageUrl ? "size-14 rounded-2xl" : "size-7"}
              resizeMode="contain"
              tintColor={user?.imageUrl ? undefined : colors.accent}
            />
          </View>
          <View className="flex-1">
            <Text className="text-lg font-sans-bold text-primary" numberOfLines={1}>
              {name}
            </Text>
            <Text className="mt-1 text-sm font-sans-medium text-muted-foreground" numberOfLines={1}>
              {email}
            </Text>
          </View>
        </View>
      </View>

      <View className="mt-6 rounded-3xl border border-border bg-card p-5">
        <Text className="mb-2 text-sm font-sans-semibold text-muted-foreground">Account</Text>
        <Text className="mb-5 text-base font-sans-medium text-primary">
          Manage the account you use to access Recurrly on this device.
        </Text>
        <Pressable
          onPress={onSignOut}
          disabled={signingOut}
          accessibilityRole="button"
          className={`items-center rounded-2xl border border-destructive/20 bg-destructive/5 py-4 ${signingOut ? "opacity-60" : ""}`}
          style={({ pressed }) => (pressed && !signingOut ? { opacity: 0.85 } : undefined)}
        >
          <Text className="text-base font-sans-bold text-destructive">
            {signingOut ? "Signing out..." : "Sign out"}
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
};

export default Settings;