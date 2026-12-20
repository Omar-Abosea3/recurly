import { Link } from 'expo-router'
import { View, Text } from 'react-native'

const SignIn = () => {
  return (
    <View>
      <Text>SignIn</Text>
      <Link href={'/(auth)/sign-up'}>Create an account</Link>
      <Link href={'/'}>Go Back</Link>
    </View>
  )
}

export default SignIn