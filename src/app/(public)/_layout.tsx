import { Stack } from 'expo-router';

const SHEET = { presentation: 'formSheet', sheetGrabberVisible: true } as const;

export default function PublicLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="search/when" options={SHEET} />
      <Stack.Screen name="search/where" options={SHEET} />
      <Stack.Screen name="search/filters" options={SHEET} />
    </Stack>
  );
}
