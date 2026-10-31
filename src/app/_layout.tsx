import { TripTheme } from '@/constants/triplounge';
import { LoungeProvider } from '@/features/lounge/store';
import { Stack, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

export default function RootLayout() {
  const segments = useSegments();
  const screen = (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: TripTheme.background },
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="login" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="diary/create" options={{ presentation: 'card' }} />
        <Stack.Screen name="notifications" options={{ presentation: 'card' }} />
        <Stack.Screen name="profile" options={{ presentation: 'card' }} />
      </Stack>
    </>
  );
  return String(segments[0]) === 'share' ? (
    screen
  ) : (
    <LoungeProvider>{screen}</LoungeProvider>
  );
}
