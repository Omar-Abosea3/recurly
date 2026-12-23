import { icons } from "@/constants/icons";
import { formatCurrency } from "@/lib/utils";
import clsx from "clsx";
import dayjs from "dayjs";
import { useRouter } from "expo-router";
import { styled } from "nativewind";
import React from "react";
import { Image, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView as RNSafeAreaView } from "react-native-safe-area-context";

const SafeAreaView = styled(RNSafeAreaView);

const SpendChart = () => {
  const days = ["Mon", "Tue", "Wed", "Thr", "Fri", "Sat", "Sun"];
  const values = [35, 30, 22, 40, 33, 20, 23];
  const maxValue = 45;
  const yLabels = [45, 35, 25, 5, 0];

  return (
    <View className="rounded-3xl bg-card p-6 border border-black/5">
      <View className="h-48 flex-row">
        {/* Y-Axis Labels */}
        <View className="justify-between pb-6 pr-2">
          {yLabels.map((label) => (
            <Text key={label} className="text-[10px] font-sans-medium text-muted-foreground text-right w-5">
              {label}
            </Text>
          ))}
        </View>

        {/* Chart Area */}
        <View className="flex-1">
          {/* Grid Lines */}
          <View className="absolute inset-0 justify-between pb-6">
            {yLabels.map((label) => (
              <View key={label} className="h-[1px] border-t border-dashed border-black/10 w-full" />
            ))}
          </View>

          {/* Bars */}
          <View className="flex-1 flex-row items-end justify-between px-2 pb-8">
            {values.map((val, i) => {
              const isHigh = days[i] === "Thr";
              const height = (val / maxValue) * 100;

              return (
                <View key={days[i]} className="items-center relative">
                  {isHigh && (
                    <View className="absolute -top-8 items-center">
                       <View className="bg-white rounded-lg px-2 py-1 shadow-sm border border-black/5">
                          <Text className="text-[10px] font-sans-bold text-accent">${val}</Text>
                       </View>
                       <View className="w-2 h-2 bg-white rotate-45 -mt-1 border-r border-b border-black/5" />
                    </View>
                  )}
                  <View 
                    style={{ height: `${height}%` }}
                    className={clsx(
                      "w-3 rounded-full",
                      isHigh ? "bg-accent" : "bg-primary"
                    )}
                  />
                </View>
              );
            })}
          </View>
          
          {/* X-Axis Labels */}
          <View className="absolute bottom-0 left-0 right-0 flex-row justify-between px-2 pb-1">
             {days.map((day) => (
               <Text key={day} className="text-[10px] font-sans-medium text-muted-foreground w-6 text-center">
                 {day}
               </Text>
             ))}
          </View>
        </View>
      </View>
    </View>
  );
};

const ExpenseSummary = () => (
  <View className="mt-4 rounded-3xl border border-black/10 bg-background p-5 flex-row justify-between items-center">
    <View>
      <Text className="text-xl font-sans-bold text-primary">Expenses</Text>
      <Text className="text-sm font-sans-medium text-muted-foreground mt-1">March 2026</Text>
    </View>
    <View className="items-end">
      <Text className="text-xl font-sans-bold text-primary">-$424.63</Text>
      <Text className="text-xs font-sans-bold text-muted-foreground mt-1">+12%</Text>
    </View>
  </View>
);

const HistoryCard = ({ name, date, amount, icon, color, billing = "per month" }: any) => (
  <View style={{ backgroundColor: color }} className="rounded-3xl p-4 flex-row items-center justify-between mb-4">
    <View className="flex-row items-center flex-1">
      <View className="bg-white/40 p-3 rounded-2xl mr-4">
        <Image source={icon} className="size-8" resizeMode="contain" />
      </View>
      <View>
        <Text className="text-lg font-sans-bold text-primary">{name}</Text>
        <Text className="text-sm font-sans-medium text-primary/60">{date}</Text>
      </View>
    </View>
    <View className="items-end">
      <Text className="text-lg font-sans-bold text-primary">{formatCurrency(amount)}</Text>
      <Text className="text-xs font-sans-medium text-primary/60">{billing}</Text>
    </View>
  </View>
);

const SectionHeader = ({ title }: { title: string }) => (
  <View className="flex-row items-center justify-between py-4 mt-2">
    <Text className="text-2xl font-sans-bold text-primary">{title}</Text>
    <Pressable className="bg-card border border-black/10 rounded-full px-4 py-1.5">
      <Text className="text-sm font-sans-bold text-primary">View all</Text>
    </Pressable>
  </View>
);

const Insights = () => {
  const router = useRouter();

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="px-5 pt-2 flex-row items-center justify-between">
        <Pressable 
          onPress={() => router.back()}
          className="size-12 rounded-full border border-black/10 items-center justify-center bg-card"
        >
          <Image source={icons.back} className="size-5" />
        </Pressable>
        <Text className="text-xl font-sans-bold text-primary">Monthly Insights</Text>
        <Pressable className="size-12 rounded-full border border-black/10 items-center justify-center bg-card">
          <Image source={icons.menu} className="size-6" />
        </Pressable>
      </View>

      <ScrollView 
        className="flex-1 px-5" 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 120 }}
      >
        <SectionHeader title="Upcoming" />
        <SpendChart />
        <ExpenseSummary />

        <SectionHeader title="History" />
        <HistoryCard 
          name="Claude" 
          date="June 25, 12:00" 
          amount={9.84} 
          icon={icons.claude} 
          color="#fcd34d" 
        />
        <HistoryCard 
          name="Canva" 
          date="June 30, 16:00" 
          amount={43.89} 
          icon={icons.canva} 
          color="#8fd1bd" 
        />
         <HistoryCard 
          name="Grammarly" 
          date="June 24, 10:30" 
          amount={15.00} 
          icon={icons.logo} 
          color="#f6eecf" 
        />
      </ScrollView>
    </SafeAreaView>
  );
};

export default Insights;
