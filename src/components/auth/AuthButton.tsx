import { ActivityIndicator, Pressable, Text } from "react-native";
import { colors } from "@/constants/theme";

type Props = {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: "primary" | "secondary";
};

export default function AuthButton({
  label,
  onPress,
  loading,
  disabled,
  variant = "primary",
}: Props) {
  const isDisabled = disabled || loading;
  const isPrimary = variant === "primary";

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: !!loading }}
      className={
        isPrimary
          ? `auth-button ${isDisabled ? "auth-button-disabled" : ""}`
          : `auth-secondary-button ${isDisabled ? "opacity-50" : ""}`
      }
      style={({ pressed }) => (pressed && !isDisabled ? { opacity: 0.85 } : undefined)}
    >
      {loading ? (
        <ActivityIndicator color={isPrimary ? colors.primary : colors.accent} />
      ) : (
        <Text className={isPrimary ? "auth-button-text" : "auth-secondary-button-text"}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}
