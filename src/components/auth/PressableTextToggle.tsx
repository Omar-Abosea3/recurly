import { Text } from "react-native";

type Props = {
  shown: boolean;
  onToggle: () => void;
  label: string;
};

export default function PressableTextToggle({ shown, onToggle, label }: Props) {
  return (
    <Text
      onPress={onToggle}
      accessibilityRole="button"
      accessibilityState={{ selected: shown }}
      className="self-end -mt-1 text-sm font-sans-semibold text-accent"
    >
      {label}
    </Text>
  );
}
