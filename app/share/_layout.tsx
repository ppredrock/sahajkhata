import { Stack } from 'expo-router';
import { colors } from '@/src/theme/colors';

export default function ShareLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    />
  );
}
