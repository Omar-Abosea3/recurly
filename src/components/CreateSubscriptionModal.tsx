import { icons } from "@/constants/icons";
import {clsx} from "clsx";
import dayjs from "dayjs";
import { useMemo, useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { posthog } from "../lib/posthog";

type Frequency = "Monthly" | "Yearly";

type Props = {
  visible: boolean;
  onClose: () => void;
  onCreate: (subscription: Subscription) => void;
};

const CATEGORIES = [
  "Entertainment",
  "AI Tools",
  "Developer Tools",
  "Design",
  "Productivity",
  "Cloud",
  "Music",
  "Other",
] as const;

const CATEGORY_COLORS: Record<string, string> = {
  Entertainment: "#f7c5a8",
  "AI Tools": "#b8d4e3",
  "Developer Tools": "#e8def8",
  Design: "#b8e8d0",
  Productivity: "#f5d7a1",
  Cloud: "#c9ddf5",
  Music: "#f2c6d8",
  Other: "#d9d9d9",
};

const getCategoryColor = (category: string) =>
  CATEGORY_COLORS[category] ?? "#d9d9d9";

const initialForm = {
  name: "",
  price: "",
  frequency: "Monthly" as Frequency,
  category: "Entertainment",
};

export default function CreateSubscriptionModal({
  visible,
  onClose,
  onCreate,
}: Props) {
  const [name, setName] = useState(initialForm.name);
  const [price, setPrice] = useState(initialForm.price);
  const [frequency, setFrequency] = useState<Frequency>(initialForm.frequency);
  const [category, setCategory] = useState(initialForm.category);

  const parsedPrice = useMemo(() => {
    const normalized = price.replace(",", ".").trim();
    if (!normalized) return NaN;
    return Number(normalized);
  }, [price]);

  const isValid = name.trim().length > 0 && Number.isFinite(parsedPrice) && parsedPrice > 0;

  const resetForm = () => {
    setName(initialForm.name);
    setPrice(initialForm.price);
    setFrequency(initialForm.frequency);
    setCategory(initialForm.category);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleSubmit = () => {
    const trimmedName = name.trim();
    const normalizedPrice = price.replace(",", ".").trim();
    const numericPrice = Number(normalizedPrice);

    if (!trimmedName || !Number.isFinite(numericPrice) || numericPrice <= 0) {
      return;
    }

    const start = dayjs();
    const renewal =
      frequency === "Monthly" ? start.add(1, "month") : start.add(1, "year");

    const subscription: Subscription & { frequency: Frequency } = {
      id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name: trimmedName,
      price: Number(numericPrice.toFixed(2)),
      currency: "USD",
      frequency,
      billing: frequency,
      category,
      status: "active",
      startDate: start.toISOString(),
      renewalDate: renewal.toISOString(),
      icon: icons.plus,
      color: getCategoryColor(category),
    };

    onCreate(subscription);
    posthog?.capture('subscription_created' , {
      subscription_name: trimmedName.trim(),
      subscription_price: numericPrice,
      subscription_frequency: frequency,
      subscription_category: category,
      
    })
    resetForm();
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1"
      >
        <Pressable className="modal-overlay" onPress={handleClose}>
          <Pressable
            className="modal-container"
            onPress={(event) => event.stopPropagation()}
          >
            <View className="modal-header">
              <Text className="modal-title">New Subscription</Text>
              <Pressable
                className="modal-close"
                onPress={handleClose}
                accessibilityRole="button"
                accessibilityLabel="Close"
              >
                <Text className="modal-close-text">×</Text>
              </Pressable>
            </View>

            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              bounces={false}
            >
              <View className="modal-body">
                <View className="auth-field">
                  <Text className="auth-label">Name</Text>
                  <TextInput
                    value={name}
                    onChangeText={setName}
                    placeholder="e.g. Netflix"
                    placeholderTextColor="rgba(0, 0, 0, 0.4)"
                    className="auth-input"
                    returnKeyType="next"
                  />
                </View>

                <View className="auth-field">
                  <Text className="auth-label">Price</Text>
                  <TextInput
                    value={price}
                    onChangeText={setPrice}
                    placeholder="0.00"
                    placeholderTextColor="rgba(0, 0, 0, 0.4)"
                    className="auth-input"
                    keyboardType="decimal-pad"
                  />
                </View>

                <View className="auth-field">
                  <Text className="auth-label">Frequency</Text>
                  <View className="picker-row">
                    {(["Monthly", "Yearly"] as const).map((option) => {
                      const active = frequency === option;
                      return (
                        <Pressable
                          key={option}
                          onPress={() => setFrequency(option)}
                          className={clsx(
                            "picker-option",
                            active && "picker-option-active",
                          )}
                        >
                          <Text
                            className={clsx(
                              "picker-option-text",
                              active && "picker-option-text-active",
                            )}
                          >
                            {option}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                <View className="auth-field">
                  <Text className="auth-label">Category</Text>
                  <View className="category-scroll">
                    {CATEGORIES.map((option) => {
                      const active = category === option;
                      return (
                        <Pressable
                          key={option}
                          onPress={() => setCategory(option)}
                          className={clsx(
                            "category-chip",
                            active && "category-chip-active",
                          )}
                        >
                          <Text
                            className={clsx(
                              "category-chip-text",
                              active && "category-chip-text-active",
                            )}
                          >
                            {option}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                <Pressable
                  onPress={handleSubmit}
                  disabled={!isValid}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: !isValid }}
                  className={clsx(
                    "auth-button",
                    !isValid && "auth-button-disabled",
                  )}
                >
                  <Text className="auth-button-text">Add subscription</Text>
                </Pressable>
              </View>
            </ScrollView>
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}
