import { colors } from "@/constants/theme";
import { forwardRef } from "react";
import { Text, TextInput, View, type TextInputProps } from "react-native";

type Props = TextInputProps & {
  label: string;
  error?: string;
};

const AuthField = forwardRef<any, Props>(function AuthField(
  { label, error, ...props },
  ref,
) {
  return (
    <View className="auth-field">
      <Text className="auth-label">{label}</Text>
      <TextInput
        ref={ref}
        placeholderTextColor={colors.mutedForeground}
        className={`auth-input ${error ? "auth-input-error" : ""}`}
        selectionColor={colors.accent}
        {...props}
      />
      {error ? <Text className="auth-error">{error}</Text> : null}
    </View>
  );
});

export default AuthField;
