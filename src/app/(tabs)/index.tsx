import "@/global.css";
import { FlatList, Image, Text, View } from "react-native";
import { SafeAreaView as RNSafeAreaView } from "react-native-safe-area-context";
import images from "@/constants/images";
import { styled } from "nativewind";
import {
  HOME_BALANCE,
  HOME_SUBSCRIPTIONS,
  UPCOMING_SUBSCRIPTIONS,
} from "@/constants/data";
import { icons } from "@/constants/icons";
import { formatCurrency } from "@/lib/utils";
import dayjs from "dayjs";
import ListHeading from "@/src/components/ListHeading";
import UpcomingSubscriptionCard from "@/src/components/UpcomingSubscriptionCard";
import SubscriptionCard from "@/src/components/SubscriptionCard";
import { useState } from "react";
import { useUser } from "@clerk/expo";
import { posthog } from "@/src/lib/posthog";
const SafeAreaView = styled(RNSafeAreaView);
export default function App() {
  const [expandedSubscriptionId, setExpandedSubscriptionId] = useState<
    string | null
  >(null);
  const { user } = useUser();
  const displayName =
    user?.firstName ||
    user?.fullName ||
    user?.primaryEmailAddress?.emailAddress?.split("@")[0] ||
    "there";
  const avatarSource = user?.imageUrl ? { uri: user.imageUrl } : images.avatar;

  return (
    <SafeAreaView className="flex-1 bg-background p-5">
      <FlatList
        ListHeaderComponent={() => (
          <>
            <View className="home-header">
              <View className="home-user">
                <Image source={avatarSource} className="home-avatar" />
                <Text className="home-user-name" numberOfLines={1}>
                  {displayName}
                </Text>
              </View>
              <Image source={icons.add} className="home-add-icon" />
            </View>
              <View className="home-balance-card">
                <Text className="home-balance-label">Balance</Text>
                <View className="home-balance-row">
                  <Text className="home-balance-amount">
                    {formatCurrency(HOME_BALANCE.amount)}
                  </Text>
                  <Text className="home-balance-date">
                    {dayjs(HOME_BALANCE.nextRenewalDate).format("MM/DD")}
                  </Text>
                </View>
              </View>

              <View className="mb-5">
                <ListHeading title="Upcoming" />
                <FlatList
                  data={UPCOMING_SUBSCRIPTIONS}
                  renderItem={({ item }) => (
                    <UpcomingSubscriptionCard data={item} />
                  )}
                  keyExtractor={(item) => item.id}
                  horizontal
                  showsVerticalScrollIndicator={false}
                  ListEmptyComponent={
                    <Text className="home-empty-state">
                      No upcoming renewals yet.
                    </Text>
                  }
                />
              </View>
              <ListHeading title="All Subscriptions" />
            </>
          )}
          data={HOME_SUBSCRIPTIONS}
          renderItem={({ item }) => (
            <SubscriptionCard
              {...item}
              expanded={expandedSubscriptionId === item.id}
              onPress={() => {
                if (expandedSubscriptionId !== item.id) {
                  posthog?.capture("subscription_expanded", {
                    subscription_id: item.id,
                    subscription_name: item.name,
                    category: item.category ?? null,
                    billing: item.billing,
                    price: item.price,
                    currency: item.currency ?? null,
                    status: item.status ?? null,
                  });
                }
                setExpandedSubscriptionId((currentId) =>
                  currentId === item.id ? null : item.id,
                );
              }}
            />
          )}
          keyExtractor={(item) => item.id}
          extraData={expandedSubscriptionId}
          showsVerticalScrollIndicator={false}
          ItemSeparatorComponent={<View className="h-4" />}
          ListEmptyComponent={
            <Text className="home-empty-state">No subscriptions yet.</Text>
          }
          contentContainerClassName="pb-30"
        />
    </SafeAreaView>
  );
}
