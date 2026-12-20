import "@/global.css"
import { Link } from "expo-router";
import { Text } from "react-native";
import { SafeAreaView  as RNSafeAreaView } from "react-native-safe-area-context";
import {styled} from 'nativewind';
const SafeAreaView = styled(RNSafeAreaView);
export default function App() {
  return (
    <SafeAreaView className="flex-1 items-center justify-center bg-background">
      <Text className="text-xl font-bold text-success">
        Welcome to Nativewind!
      </Text>
      <Link href={'/onboarding'} className="mt-4 rounded bg-primary text-white p-4 " >Go To Boarding</Link>
      <Link href={'/(auth)/sign-in'} className="mt-4 rounded bg-primary text-white p-4 " >Go To SignIn</Link>
      <Link href={'/(auth)/sign-up'} className="mt-4 rounded bg-primary text-white p-4 " >Go To SignUp</Link>
      <Link href={{
        pathname:'/subscriptions/[id]',
        params:{id:'shopify'}
      }} className="mt-4 rounded bg-primary text-white p-4 " >Go To Shopify Subscription</Link>
    </SafeAreaView>
  );
}