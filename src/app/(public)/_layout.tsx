import { Stack } from 'expo-router';

// The screen draws its own sheet (components/sheet.tsx) over the list, as in the prototype:
// a native formSheet here would show a second, empty sheet behind it.
const OVER_LIST = {
  presentation: 'transparentModal',
  animation: 'none',
  contentStyle: { backgroundColor: 'transparent' },
} as const;

// The reminder at opening is drawn over the home screen, darkened, as in the prototype.
const OVER_HOME = {
  presentation: 'transparentModal',
  animation: 'none',
  contentStyle: { backgroundColor: 'transparent' },
} as const;

export default function PublicLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="search/when" options={OVER_LIST} />
      <Stack.Screen name="search/where" options={OVER_LIST} />
      <Stack.Screen name="search/filters" options={OVER_LIST} />
      <Stack.Screen name="reminder" options={OVER_HOME} />
    </Stack>
  );
}
