import { useMemo, useState } from "react";
import { FlatList, Text, TextInput, View } from "react-native";
import { SafeAreaView as RNSafeAreaView } from "react-native-safe-area-context";
import { styled } from "nativewind";
import SubscriptionCard from "@/src/components/SubscriptionCard";
import { useSubscriptions } from "@/src/lib/subscriptionsStore";

const SafeAreaView = styled(RNSafeAreaView);

const Subscriptions = () => {
  const subscriptions = useSubscriptions();
  const [query, setQuery] = useState("");
  const [expandedSubscriptionId, setExpandedSubscriptionId] = useState<
    string | null
  >(null);

  const filteredSubscriptions = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) return subscriptions;

    return subscriptions.filter((subscription) => {
      const haystack = [
        subscription.name,
        subscription.category,
        subscription.plan,
        subscription.billing,
        subscription.status,
        subscription.paymentMethod,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return haystack.includes(normalizedQuery);
    });
  }, [query, subscriptions]);

  return (
    <SafeAreaView className="flex-1 bg-background p-5">
      <FlatList
        data={filteredSubscriptions}
        keyExtractor={(item) => item.id}
        extraData={[expandedSubscriptionId, query]}
        showsVerticalScrollIndicator={false}
        contentContainerClassName="pb-30"
        ItemSeparatorComponent={<View className="h-4" />}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        ListHeaderComponent={
          <View className="mb-5">
            <Text className="subscriptions-title">Subscriptions</Text>
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search subscriptions"
              placeholderTextColor="rgba(0, 0, 0, 0.45)"
              autoCorrect={false}
              autoCapitalize="none"
              clearButtonMode="while-editing"
              className="subscriptions-search"
            />
          </View>
        }
        renderItem={({ item }) => (
          <SubscriptionCard
            {...item}
            expanded={expandedSubscriptionId === item.id}
            onPress={() =>
              setExpandedSubscriptionId((currentId) =>
                currentId === item.id ? null : item.id,
              )
            }
          />
        )}
        ListEmptyComponent={
          <Text className="home-empty-state">
            {query.trim()
              ? "No subscriptions match your search."
              : "No subscriptions yet."}
          </Text>
        }
      />
    </SafeAreaView>
  );
};

export default Subscriptions;